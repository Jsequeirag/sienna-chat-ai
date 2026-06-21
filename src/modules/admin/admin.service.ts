import fs from "fs";
import path from "path";
import { AppError } from "../../shared/errors/AppError";
import { createIntentEngine } from "../intents/intentEngine";
import type {
  AIProvider,
  DataRepository,
  IntentConfig,
  IntentEngine,
} from "../../types/index";

interface AdminServiceOptions {
  promptsDir: string;
  intentsFile: string;
  aiProvider: AIProvider;
  dataRepository: DataRepository;
  intentEngine: IntentEngine;
}

interface PromptFile {
  filename: string;
  content: string;
}

export const createAdminService = ({
  promptsDir,
  intentsFile,
  aiProvider,
  dataRepository,
  intentEngine,
}: AdminServiceOptions) => {
  const safeFilename = (name: string): string | null =>
    /^[a-zA-Z0-9_-]+\.txt$/.test(name) ? name : null;

  const readIntents = (): IntentConfig[] => {
    return JSON.parse(fs.readFileSync(intentsFile, "utf8")) as IntentConfig[];
  };

  const updateIntent = (name: string, data: Partial<IntentConfig>) => {
    const intents = readIntents();
    const idx = intents.findIndex((i) => i.name === name);
    if (idx === -1) {
      throw new AppError("Intent no encontrado", 404, "INTENT_NOT_FOUND");
    }
    intents[idx] = { ...intents[idx], ...data };
    fs.writeFileSync(intentsFile, JSON.stringify(intents, null, 2), "utf8");
    intentEngine.invalidate();
    return intents[idx];
  };

  const readPrompt = (filename: string): PromptFile => {
    const name = safeFilename(filename);
    if (!name) {
      throw new AppError("Nombre de archivo inválido", 400, "INVALID_FILENAME");
    }
    const filePath = path.join(promptsDir, name);
    if (!fs.existsSync(filePath)) {
      throw new AppError("Archivo no encontrado", 404, "PROMPT_NOT_FOUND");
    }
    return { filename: name, content: fs.readFileSync(filePath, "utf8") };
  };

  const updatePrompt = (filename: string, content: string) => {
    const name = safeFilename(filename);
    if (!name) {
      throw new AppError("Nombre de archivo inválido", 400, "INVALID_FILENAME");
    }
    const filePath = path.join(promptsDir, name);
    if (!fs.existsSync(filePath)) {
      throw new AppError("Archivo no encontrado", 404, "PROMPT_NOT_FOUND");
    }
    fs.writeFileSync(filePath, content, "utf8");
    intentEngine.invalidate();
    return { ok: true };
  };

  const testMessage = async (message: string) => {
    const decisionsPrompt = fs.readFileSync(
      path.join(promptsDir, "decisions.txt"),
      "utf8"
    );
    const classifierChat = aiProvider.createChat(decisionsPrompt);
    const classifierResult = await classifierChat.sendMessage({ message });
    const intent = classifierResult.text.trim();

    const freshEngine = createIntentEngine({
      aiProvider,
      dataRepository,
      promptsDir,
      intentsFile,
    });
    const intentsConfig = freshEngine.loadIntents();
    const handlers = freshEngine.buildHandlers();
    const fallback =
      intentsConfig.find((i) => i.name === "Out of context") || intentsConfig[0];
    const intentConfig =
      intentsConfig.find((i) => i.name === intent) || fallback;
    const handler = handlers[intentConfig.name];

    const { result } = await handler(message, []);
    return { intent: intentConfig.name, response: result };
  };

  return {
    readIntents,
    updateIntent,
    readPrompt,
    updatePrompt,
    testMessage,
  };
};

export type AdminService = ReturnType<typeof createAdminService>;
