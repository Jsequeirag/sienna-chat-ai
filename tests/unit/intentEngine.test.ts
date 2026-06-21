import path from "path";
import { fileURLToPath } from "url";
import { createIntentEngine } from "../../src/modules/intents/intentEngine";
import { describe, it, expect } from "vitest";
import type { AIProvider, DataRepository } from "../../src/types/index";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const createFakeAIProvider = (): AIProvider => ({
  createChat: () => ({
    sendMessage: async ({ message }: { message: string }) => ({
      text: `Respuesta: ${message}`,
    }),
  }),
});

const createFakeDataRepository = (data: unknown[] = []): DataRepository => ({
  getAll: async () => data,
  invalidate: () => {},
});

describe("createIntentEngine", () => {
  it("builds handlers for simple and static intents", () => {
    const engine = createIntentEngine({
      aiProvider: createFakeAIProvider(),
      dataRepository: createFakeDataRepository(),
      promptsDir: path.join(__dirname, "../../src/prompts"),
      intentsFile: path.join(__dirname, "../../src/config/intents.json"),
    });

    const handlers = engine.buildHandlers();
    expect(handlers["Greeting"]).toBeDefined();
    expect(handlers["About Sienna"]).toBeDefined();
    expect(handlers["Out of context"]).toBeDefined();
  });

  it("builds handlers for dataSearch intents", () => {
    const engine = createIntentEngine({
      aiProvider: createFakeAIProvider(),
      dataRepository: createFakeDataRepository([{ id: 1 }]),
      promptsDir: path.join(__dirname, "../../src/prompts"),
      intentsFile: path.join(__dirname, "../../src/config/intents.json"),
    });

    const handlers = engine.buildHandlers();
    expect(handlers["Direct property inquiry"]).toBeDefined();
    expect(handlers["Indirect property inquiry"]).toBeDefined();
  });
});
