import fs from "fs";
import path from "path";
import { getArrayJSON } from "../../utils/getArrayJSON";
import type {
  AIProvider,
  DataRepository,
  IntentConfig,
  IntentHandler,
  ChatMessage,
} from "../../types/index";

interface IntentEngineOptions {
  aiProvider: AIProvider;
  dataRepository: DataRepository;
  promptsDir: string;
  intentsFile: string;
}

interface IntentEngine {
  buildHandlers: () => Record<string, IntentHandler>;
  invalidate: () => void;
  loadIntents: () => IntentConfig[];
}

export const createIntentEngine = ({
  aiProvider,
  dataRepository,
  promptsDir,
  intentsFile,
}: IntentEngineOptions): IntentEngine => {
  let cachedHandlers: Record<string, IntentHandler> | null = null;

  const loadPrompt = (promptFile: string) =>
    fs.readFileSync(path.join(promptsDir, promptFile), "utf8");

  const loadIntents = (): IntentConfig[] =>
    JSON.parse(fs.readFileSync(intentsFile, "utf8")) as IntentConfig[];

  const buildHandler = (intentConfig: IntentConfig): IntentHandler => {
    const { handlerType, promptFile, returnsJSON, dataInstruction } =
      intentConfig;
    const prompt = loadPrompt(promptFile);

    if (handlerType === "static") {
      return async () => ({ result: prompt, rawText: prompt });
    }

    if (handlerType === "simple") {
      return async (message: string, history: ChatMessage[] = []) => {
        const chat = aiProvider.createChat(prompt, history);
        const response = await chat.sendMessage({ message });
        const text = response.text.trim();
        return { result: text, rawText: text };
      };
    }

    if (handlerType === "dataSearch") {
      return async (message: string, history: ChatMessage[] = []) => {
        const data = await dataRepository.getAll();
        const systemInstruction = [dataInstruction, JSON.stringify(data)].join(
          "\n"
        );
        const chat = aiProvider.createChat(systemInstruction, history);
        const response = await chat.sendMessage({
          message: [prompt, message].join("\n"),
        });
        return {
          result: returnsJSON ? getArrayJSON(response.text) : response.text.trim(),
          rawText: response.text,
        };
      };
    }

    throw new Error(`handlerType desconocido: ${handlerType}`);
  };

  const buildHandlers = (): Record<string, IntentHandler> => {
    if (cachedHandlers) return cachedHandlers;
    const intentsConfig = loadIntents();
    cachedHandlers = Object.fromEntries(
      intentsConfig.map((intent) => [intent.name, buildHandler(intent)])
    );
    return cachedHandlers;
  };

  const invalidate = () => {
    cachedHandlers = null;
  };

  return { buildHandlers, invalidate, loadIntents };
};
