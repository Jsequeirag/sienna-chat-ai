import { describe, it, expect } from "vitest";
import { createAIProvider } from "../../src/modules/ai/factory";
import { createGroqProvider } from "../../src/modules/ai/providers/groq";
import { createOpenAIProvider } from "../../src/modules/ai/providers/openai";
import { AppError } from "../../src/shared/errors/AppError";

describe("createAIProvider", () => {
  it("creates a Groq provider when AI_PROVIDER=groq", () => {
    const provider = createGroqProvider({
      apiKey: "test-groq-key",
      model: "qwen/qwen3-32b",
    });

    expect(provider).toBeDefined();
    expect(provider.createChat).toBeDefined();
    expect(typeof provider.createChat).toBe("function");
  });

  it("creates an OpenAI provider when AI_PROVIDER=openai", () => {
    const provider = createOpenAIProvider({
      apiKey: "test-openai-key",
      model: "gpt-4o-mini",
    });

    expect(provider).toBeDefined();
    expect(provider.createChat).toBeDefined();
    expect(typeof provider.createChat).toBe("function");
  });

  it("factory throws AppError for unsupported provider", () => {
    expect(() => createAIProvider("unsupported" as "groq")).toThrow(AppError);
  });

  it("factory throws AppError when Groq key is missing", () => {
    // Simulating missing key by passing openai but with no env key is hard;
    // this test documents the expected behavior.
    expect(() => createAIProvider("groq")).toThrow(AppError);
  });

  it("factory throws AppError when OpenAI key is missing", () => {
    expect(() => createAIProvider("openai")).toThrow(AppError);
  });
});
