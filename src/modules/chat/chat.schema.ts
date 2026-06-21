import { z } from "zod";

export const chatRequestSchema = z.object({
  message: z.string().min(1).max(2000),
  sessionId: z.string().uuid().optional(),
});

export const sessionIdParamSchema = z.object({
  sessionId: z.string().uuid(),
});

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
