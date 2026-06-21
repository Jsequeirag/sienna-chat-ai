import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import type {
  AIProvider,
  SessionRepository,
  ChatMessage,
  IntentEngine,
} from "../../types/index";

interface ChatServiceOptions {
  aiProvider: AIProvider;
  intentEngine: IntentEngine;
  sessionRepository: SessionRepository;
  promptsDir: string;
  maxHistoryMessages?: number;
}

interface ProcessMessageResult {
  sessionId: string;
  data: unknown;
}

export const createChatService = ({
  aiProvider,
  intentEngine,
  sessionRepository,
  promptsDir,
  maxHistoryMessages = 20,
}: ChatServiceOptions) => {
  const loadDecisionsPrompt = () =>
    fs.readFileSync(path.join(promptsDir, "decisions.txt"), "utf8");

  const trimHistory = (history: ChatMessage[]) => {
    if (history.length <= maxHistoryMessages) return history;
    return history.slice(history.length - maxHistoryMessages);
  };

  const processMessage = async ({
    message,
    sessionId,
  }: {
    message: string;
    sessionId?: string;
  }): Promise<ProcessMessageResult> => {
    const sid = sessionId || uuidv4();
    const history = await sessionRepository.get(sid);

    const decisionsPrompt = loadDecisionsPrompt();
    const classifierChat = aiProvider.createChat(decisionsPrompt);
    const classifierResult = await classifierChat.sendMessage({ message });
    const intent = classifierResult.text.trim();

    const handlers = intentEngine.buildHandlers();
    const fallback =
      handlers["Out of context"] || Object.values(handlers)[0];
    const handler = handlers[intent] || fallback;

    const { result, rawText } = await handler(message, history);

    const updatedHistory = trimHistory([
      ...history,
      { role: "user", content: message },
      { role: "assistant", content: rawText },
    ]);

    await sessionRepository.set(sid, updatedHistory);

    return { sessionId: sid, data: result };
  };

  const deleteSession = async (sessionId: string) => {
    await sessionRepository.del(sessionId);
    return { ok: true };
  };

  return { processMessage, deleteSession };
};

export type ChatService = ReturnType<typeof createChatService>;
