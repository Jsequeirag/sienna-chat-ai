import express from "express";
import type { RequestHandler } from "express";
import { securityMiddlewares } from "./config/security";
import { requestLogger } from "./shared/middlewares/requestLogger";
import { errorHandler } from "./shared/middlewares/errorHandler";
import { AppError } from "./shared/errors/AppError";
import { createChatRouter } from "./modules/chat/chat.routes";
import { createAdminRouter } from "./modules/admin/admin.routes";
import { createChatController } from "./modules/chat/chat.controller";
import { createAdminController } from "./modules/admin/admin.controller";
import { createChatService } from "./modules/chat/chat.service";
import { createAdminService } from "./modules/admin/admin.service";
import { createIntentEngine } from "./modules/intents/intentEngine";
import { env } from "./config/env";
import path from "path";
import { fileURLToPath } from "url";
import type { Application } from "express";
import type {
  AIProvider,
  SessionRepository,
  DataRepository,
} from "./types/index";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface CreateAppOptions {
  aiProvider: AIProvider;
  sessionRepository: SessionRepository;
  dataRepository: DataRepository;
  rateLimiter: RequestHandler;
  promptsDir?: string;
  intentsFile?: string;
  adminPanelPath?: string;
  adminEnabled?: boolean;
  adminToken?: string;
  maxHistoryMessages?: number;
}

export const createApp = (options: CreateAppOptions): Application => {
  const {
    aiProvider,
    sessionRepository,
    dataRepository,
    rateLimiter,
    promptsDir = path.join(__dirname, "prompts"),
    intentsFile = path.join(__dirname, "config", "intents.json"),
    adminPanelPath = path.join(__dirname, "public", "admin", "index.html"),
    adminEnabled = env.ADMIN_ENABLED,
    adminToken = env.ADMIN_TOKEN,
    maxHistoryMessages = env.MAX_HISTORY_MESSAGES,
  } = options;

  const intentEngine = createIntentEngine({
    aiProvider,
    dataRepository,
    promptsDir,
    intentsFile,
  });

  const chatService = createChatService({
    aiProvider,
    intentEngine,
    sessionRepository,
    promptsDir,
    maxHistoryMessages,
  });

  const adminService = createAdminService({
    promptsDir,
    intentsFile,
    aiProvider,
    dataRepository,
    intentEngine,
  });

  const chatController = createChatController(chatService);
  const adminController = createAdminController(adminService);

  const app = express();

  app.use(securityMiddlewares);
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  if (env.NODE_ENV !== "test") {
    app.use(requestLogger);
  }

  app.get("/health", (_req, res) => {
    res.json({
      success: true,
      data: {
        status: "ok",
        timestamp: new Date().toISOString(),
        version: process.env.npm_package_version || "1.0.0",
        environment: env.NODE_ENV,
      },
    });
  });

  app.use(createChatRouter(chatController, rateLimiter));

  if (adminEnabled) {
    app.use(
      "/admin",
      createAdminRouter({
        adminController,
        adminToken,
        adminPanelPath,
      })
    );
  }

  app.use((_req, _res, next) => {
    next(new AppError("Ruta no encontrada", 404, "NOT_FOUND"));
  });

  app.use(errorHandler);

  return app;
};
