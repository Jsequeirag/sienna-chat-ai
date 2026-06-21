import express, { type Router } from "express";
import type { Request, Response, NextFunction, RequestHandler } from "express";
import { validate } from "../../shared/middlewares/validate";
import { AppError } from "../../shared/errors/AppError";
import {
  updateIntentSchema,
  updatePromptSchema,
  testMessageSchema,
  filenameParamSchema,
  intentNameParamSchema,
} from "./admin.schema";
import type { AdminController } from "./admin.controller";

interface CreateAdminRouterOptions {
  adminController: AdminController;
  adminToken: string;
  adminPanelPath: string;
}

export const createAdminRouter = ({
  adminController,
  adminToken,
  adminPanelPath,
}: CreateAdminRouterOptions): Router => {
  const router = express.Router();

  router.get("/", (_req: Request, res: Response) => {
    res.sendFile(adminPanelPath);
  });

  const authMiddleware: RequestHandler = (
    req: Request,
    _res: Response,
    next: NextFunction
  ) => {
    const header = req.headers["authorization"] ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!adminToken || token !== adminToken) {
      throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
    }
    next();
  };

  router.use(authMiddleware);

  router.get("/intents", adminController.listIntents);

  router.put(
    "/intents/:name",
    validate({ params: intentNameParamSchema, body: updateIntentSchema }),
    adminController.updateIntent
  );

  router.get(
    "/prompts/:filename",
    validate({ params: filenameParamSchema }),
    adminController.readPrompt
  );

  router.put(
    "/prompts/:filename",
    validate({
      params: filenameParamSchema,
      body: updatePromptSchema,
    }),
    adminController.updatePrompt
  );

  router.post(
    "/test",
    validate({ body: testMessageSchema }),
    adminController.testMessage
  );

  return router;
};
