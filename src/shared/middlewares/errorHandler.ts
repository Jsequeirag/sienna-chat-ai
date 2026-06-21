import type { ErrorRequestHandler } from "express";
import { AppError } from "../errors/AppError";
import { logger } from "../../config/logger";
import { env } from "../../config/env";

export const errorHandler: ErrorRequestHandler = (
  err,
  _req,
  res,
  _next
) => {
  const isOperational = err instanceof AppError && err.isOperational;
  const statusCode = isOperational ? err.statusCode : 500;
  const code = isOperational ? err.code : "INTERNAL_ERROR";
  const message = isOperational
    ? err.message
    : "Ocurrió un error interno. Por favor intenta más tarde.";

  if (!isOperational) {
    logger.error({ err }, "Unhandled error");
  } else if (statusCode >= 500) {
    logger.error({ err }, "Operational server error");
  } else {
    logger.warn({ err }, "Operational client error");
  }

  res.status(statusCode).json({
    success: false,
    code,
    message,
    ...(env.NODE_ENV === "development" && { stack: err.stack }),
  });
};
