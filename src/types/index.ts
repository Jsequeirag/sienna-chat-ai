export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ChatInstance {
  sendMessage: (input: { message: string }) => Promise<{ text: string }>;
}

export interface AIProvider {
  createChat: (
    systemInstruction: string,
    history?: ChatMessage[]
  ) => ChatInstance;
}

export interface SessionRepository {
  get: (sessionId: string) => Promise<ChatMessage[]>;
  set: (sessionId: string, history: ChatMessage[]) => Promise<void>;
  del: (sessionId: string) => Promise<void>;
}

export interface DataRepository {
  getAll: () => Promise<unknown[]>;
  invalidate: () => void;
}

export interface IntentEngine {
  buildHandlers: () => Record<string, IntentHandler>;
  invalidate: () => void;
  loadIntents: () => IntentConfig[];
}

export interface IntentConfig {
  name: string;
  promptFile: string;
  handlerType: "simple" | "dataSearch" | "static";
  returnsJSON: boolean;
  dataInstruction?: string;
}

export interface HandlerResult {
  result: unknown;
  rawText: string;
}

export type IntentHandler = (
  message: string,
  history?: ChatMessage[]
) => Promise<HandlerResult>;
