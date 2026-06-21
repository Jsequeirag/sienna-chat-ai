import Groq from "groq-sdk";
import type { ChatCompletionCreateParamsNonStreaming } from "groq-sdk/resources/chat/completions";
import type { AIProvider, ChatMessage, ChatInstance } from "../../../types/index";

interface GroqProviderOptions {
  apiKey: string;
  model: string;
  reasoningEffort?: string;
}

const stripThinking = (text: string) =>
  text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();

export const createGroqProvider = ({
  apiKey,
  model,
  reasoningEffort,
}: GroqProviderOptions): AIProvider => {
  const groq = new Groq({ apiKey });

  const createChat = (
    systemInstruction: string,
    history: ChatMessage[] = []
  ): ChatInstance => ({
    sendMessage: async ({ message }: { message: string }) => {
      if (!apiKey) {
        throw new Error("GROQ_API_KEY is required to use Groq provider");
      }
      const params: ChatCompletionCreateParamsNonStreaming = {
        model,
        messages: [
          { role: "system", content: systemInstruction },
          ...history,
          { role: "user", content: message },
        ],
        temperature: 0.7,
        max_completion_tokens: 4096,
        stream: false,
      };

      if (reasoningEffort) {
        params.reasoning_effort = reasoningEffort as
          | "default"
          | "none"
          | "low"
          | "medium"
          | "high";
      }

      const completion = await groq.chat.completions.create(params);
      const text = stripThinking(
        completion.choices[0]?.message?.content ?? ""
      );
      return { text };
    },
  });

  return { createChat };
};
