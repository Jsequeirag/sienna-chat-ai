import type { Request, Response, NextFunction, RequestHandler } from "express";
import type { ZodSchema } from "zod";
import { AppError } from "../errors/AppError";
import { asyncHandler } from "./asyncHandler";

interface ValidationSchemas {
  body?: ZodSchema<unknown>;
  params?: ZodSchema<unknown>;
  query?: ZodSchema<unknown>;
}

export const validate =
  (schemas: ValidationSchemas): RequestHandler =>
  asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
    const locations: Array<"body" | "params" | "query"> = [
      "body",
      "params",
      "query",
    ];
    for (const location of locations) {
      const schema = schemas[location];
      if (schema && req[location]) {
        const result = await schema.safeParseAsync(req[location]);
        if (!result.success) {
          const issues = result.error.issues.map(
            (i) => `${i.path.join(".")}: ${i.message}`
          );
          throw new AppError(
            `Validation error: ${issues.join("; ")}`,
            400,
            "VALIDATION_ERROR"
          );
        }
        req[location] = result.data;
      }
    }
    next();
  });
