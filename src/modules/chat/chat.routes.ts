import express, { type Router } from "express";
import type { RequestHandler } from "express";
import { validate } from "../../shared/middlewares/validate";
import { chatRequestSchema, sessionIdParamSchema } from "./chat.schema";
import type { ChatController } from "./chat.controller";

export const createChatRouter = (
  chatController: ChatController,
  rateLimiter: RequestHandler
): Router => {
  const router = express.Router();

  router.post(
    "/searchPropertiesIAPowered",
    rateLimiter,
    validate({ body: chatRequestSchema }),
    chatController.searchPropertiesIAPowered
  );

  router.delete(
    "/session/:sessionId",
    validate({ params: sessionIdParamSchema }),
    chatController.deleteSession
  );

  return router;
};
