import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/middlewares/asyncHandler";
import type { ChatService } from "./chat.service";

export const createChatController = (chatService: ChatService) => ({
  searchPropertiesIAPowered: asyncHandler(
    async (req: Request, res: Response) => {
      const { message, sessionId } = req.body as {
        message: string;
        sessionId?: string;
      };
      const result = await chatService.processMessage({ message, sessionId });
      res.json({ success: true, data: result });
    }
  ),

  deleteSession: asyncHandler(async (req: Request, res: Response) => {
    const { sessionId } = req.params as { sessionId: string };
    await chatService.deleteSession(sessionId);
    res.json({ success: true, data: { ok: true } });
  }),
});

export type ChatController = ReturnType<typeof createChatController>;
