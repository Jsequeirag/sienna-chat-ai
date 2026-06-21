import type { AIProvider, ChatMessage } from "../../src/types/index";

interface FakeAIProviderOptions {
  classifyAs?: string;
  responseText?: string;
}

export const createFakeAIProvider = (
  options: FakeAIProviderOptions = {}
): AIProvider => {
  const { classifyAs = "Greeting", responseText = "¡Hola! Soy Sienna 🤖" } =
    options;

  return {
    createChat: (systemInstruction: string, _history: ChatMessage[] = []) => ({
      sendMessage: async ({ message: _message }: { message: string }) => {
        const isClassifier =
          systemInstruction.toLowerCase().includes("classify") ||
          systemInstruction.toLowerCase().includes("categor") ||
          systemInstruction.includes("Greeting");

        if (isClassifier) {
          return { text: classifyAs };
        }
        return { text: responseText };
      },
    }),
  };
};
