import OpenAI from "openai";
import type { AIProvider, ChatMessage, ChatInstance } from "../../../types/index";

interface OpenAIProviderOptions {
  apiKey: string;
  model: string;
  baseURL?: string;
}

const stripThinking = (text: string) =>
  text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();

export const createOpenAIProvider = ({
  apiKey,
  model,
  baseURL,
}: OpenAIProviderOptions): AIProvider => {
  const openai = new OpenAI({ apiKey, baseURL });

  const createChat = (
    systemInstruction: string,
    history: ChatMessage[] = []
  ): ChatInstance => ({
    sendMessage: async ({ message }: { message: string }) => {
      if (!apiKey) {
        throw new Error("OPENAI_API_KEY is required to use OpenAI provider");
      }

      const completion = await openai.chat.completions.create({
        model,
        messages: [
          { role: "system", content: systemInstruction },
          ...history,
          { role: "user", content: message },
        ],
        temperature: 0.7,
        max_completion_tokens: 4096,
        stream: false,
      });

      const text = stripThinking(
        completion.choices[0]?.message?.content ?? ""
      );
      return { text };
    },
  });

  return { createChat };
};
