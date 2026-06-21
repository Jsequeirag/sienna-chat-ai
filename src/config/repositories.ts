import { env } from "./env";
import { createAIProvider } from "../modules/ai/factory";
import {
  createMemorySessionRepository,
  createRedisSessionRepository,
} from "../modules/sessions/session.repository";
import { createRestDataRepository } from "../modules/data/data.repository";
import type { SessionRepository, DataRepository } from "../types/index";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const datasource = JSON.parse(
  readFileSync(path.join(__dirname, "datasource.json"), "utf8")
) as {
  type: string;
  url: string;
  dtoFile?: string;
};

export { createAIProvider };

export const createSessionRepository = (): SessionRepository => {
  if (env.SESSION_BACKEND === "redis") {
    if (!env.REDIS_URL) {
      throw new Error("REDIS_URL is required when SESSION_BACKEND=redis");
    }
    return createRedisSessionRepository(env.REDIS_URL, env.SESSION_TTL_MINUTES);
  }
  return createMemorySessionRepository(env.SESSION_TTL_MINUTES);
};

export const createDataRepository = (): DataRepository => {
  return createRestDataRepository({
    url: datasource.url,
    dtoFile: datasource.dtoFile,
    cacheTtlSeconds: env.DATA_CACHE_TTL_SECONDS,
  });
};
