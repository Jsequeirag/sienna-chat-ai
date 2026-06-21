import { AppError } from "../../shared/errors/AppError";
import { env } from "../../config/env";
import { createGroqProvider } from "./providers/groq";
import { createOpenAIProvider } from "./providers/openai";
import type { AIProvider } from "../../types/index";

export type AIProviderName = "groq" | "openai";

export const createAIProvider = (
  providerName: AIProviderName = env.AI_PROVIDER as AIProviderName
): AIProvider => {
  switch (providerName) {
    case "groq": {
      if (!env.GROQ_API_KEY) {
        throw new AppError(
          "GROQ_API_KEY is required when AI_PROVIDER=groq",
          500,
          "AI_PROVIDER_CONFIG_ERROR"
        );
      }
      return createGroqProvider({
        apiKey: env.GROQ_API_KEY,
        model: env.GROQ_MODEL,
        reasoningEffort: env.GROQ_REASONING_EFFORT,
      });
    }

    case "openai": {
      if (!env.OPENAI_API_KEY) {
        throw new AppError(
          "OPENAI_API_KEY is required when AI_PROVIDER=openai",
          500,
          "AI_PROVIDER_CONFIG_ERROR"
        );
      }
      return createOpenAIProvider({
        apiKey: env.OPENAI_API_KEY,
        model: env.OPENAI_MODEL,
        baseURL: env.OPENAI_API_BASE_URL || undefined,
      });
    }

    default:
      throw new AppError(
        `Unsupported AI provider: ${providerName}`,
        500,
        "AI_PROVIDER_CONFIG_ERROR"
      );
  }
};
