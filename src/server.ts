import type { Application } from "express";
import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { rateLimiter } from "./config/security";
import {
  createAIProvider,
  createSessionRepository,
  createDataRepository,
} from "./config/repositories";

const aiProvider = createAIProvider();
const sessionRepository = createSessionRepository();
const dataRepository = createDataRepository();

const app: Application = createApp({
  aiProvider,
  sessionRepository,
  dataRepository,
  rateLimiter,
});

const server = app.listen(env.PORT, () => {
  logger.info(
    `🚀 Servidor Express corriendo en http://localhost:${env.PORT} [${env.NODE_ENV}]`
  );
});

export { app, server };
