import { z } from "zod";

export const updateIntentSchema = z.object({
  name: z.string().min(1).optional(),
  promptFile: z.string().min(1).optional(),
  handlerType: z.enum(["simple", "dataSearch", "static"]).optional(),
  returnsJSON: z.boolean().optional(),
  dataInstruction: z.string().optional(),
});

export const updatePromptSchema = z.object({
  content: z.string(),
});

export const testMessageSchema = z.object({
  message: z.string().min(1).max(2000),
});

export const filenameParamSchema = z.object({
  filename: z.string().regex(/^[a-zA-Z0-9_-]+\.txt$/),
});

export const intentNameParamSchema = z.object({
  name: z.string().min(1),
});
