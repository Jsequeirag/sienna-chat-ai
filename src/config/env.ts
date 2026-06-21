import dotenv from "dotenv";
import { cleanEnv, str, port, num, bool } from "envalid";

dotenv.config();

// Permite conexiones HTTPS en redes con certificados corporativos/proxy
if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0") {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

export const env = cleanEnv(process.env, {
  NODE_ENV: str({
    choices: ["development", "test", "production"],
    default: "development",
  }),
  PORT: port({ default: 3000 }),
  CORS_ORIGIN: str({ default: "*" }),
  LOG_LEVEL: str({
    choices: ["trace", "debug", "info", "warn", "error", "fatal"],
    default: "info",
  }),

  // AI provider
  AI_PROVIDER: str({
    choices: ["groq", "openai"],
    default: "groq",
  }),

  // Groq
  GROQ_API_KEY: str({ default: "" }),
  GROQ_MODEL: str({ default: "qwen/qwen3-32b" }),
  GROQ_REASONING_EFFORT: str({ default: "" }),

  // OpenAI
  OPENAI_API_KEY: str({ default: "" }),
  OPENAI_MODEL: str({ default: "gpt-4o-mini" }),
  OPENAI_API_BASE_URL: str({ default: "" }),

  // Data source
  PROPERTIES_API_URL: str({ default: "" }),
  DATA_CACHE_TTL_SECONDS: num({ default: 300 }),

  // Sessions
  SESSION_BACKEND: str({ choices: ["memory", "redis"], default: "memory" }),
  SESSION_TTL_MINUTES: num({ default: 30 }),
  REDIS_URL: str({ default: "" }),
  MAX_HISTORY_MESSAGES: num({ default: 20 }),

  // Admin panel
  ADMIN_TOKEN: str({ default: "" }),
  ADMIN_ENABLED: bool({ default: true }),

  // Security
  RATE_LIMIT_WINDOW_MS: num({ default: 15 * 60 * 1000 }),
  RATE_LIMIT_MAX: num({ default: 100 }),
});
