import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/middlewares/asyncHandler";
import type { AdminService } from "./admin.service";

export const createAdminController = (adminService: AdminService) => ({
  listIntents: asyncHandler(async (_req: Request, res: Response) => {
    const intents = adminService.readIntents();
    res.json({ success: true, data: intents });
  }),

  updateIntent: asyncHandler(async (req: Request, res: Response) => {
    const { name } = req.params as { name: string };
    const updated = adminService.updateIntent(name, req.body);
    res.json({ success: true, data: updated });
  }),

  readPrompt: asyncHandler(async (req: Request, res: Response) => {
    const { filename } = req.params as { filename: string };
    const prompt = adminService.readPrompt(filename);
    res.json({ success: true, data: prompt });
  }),

  updatePrompt: asyncHandler(async (req: Request, res: Response) => {
    const { filename } = req.params as { filename: string };
    const { content } = req.body as { content: string };
    await adminService.updatePrompt(filename, content);
    res.json({ success: true, data: { ok: true } });
  }),

  testMessage: asyncHandler(async (req: Request, res: Response) => {
    const { message } = req.body as { message: string };
    const result = await adminService.testMessage(message);
    res.json({ success: true, data: result });
  }),
});

export type AdminController = ReturnType<typeof createAdminController>;
