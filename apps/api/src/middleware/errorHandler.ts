import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}

export function errorHandlerMiddleware(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId =
    typeof res.locals.requestId === "string"
      ? res.locals.requestId
      : crypto.randomUUID();

  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "_body";
      if (!fieldErrors[key]) {
        fieldErrors[key] = [];
      }
      fieldErrors[key].push(issue.message);
    }
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed.",
        requestId,
        fieldErrors,
      },
    });
    return;
  }

  if (error instanceof AppError) {
    res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        requestId,
      },
    });
    return;
  }

  // Handle PostgreSQL unique-violation & foreign-key codes safely without leaking SQL.
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string"
  ) {
    const pgCode = (error as { code: string }).code;
    if (pgCode === "23505") {
      res.status(409).json({
        error: {
          code: "CONFLICT",
          message: "A record with that unique value already exists.",
          requestId,
        },
      });
      return;
    }
    if (pgCode === "23503") {
      res.status(400).json({
        error: {
          code: "INVALID_REFERENCE",
          message: "Referenced resource does not exist.",
          requestId,
        },
      });
      return;
    }
  }

  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected internal error occurred.",
      requestId,
    },
  });
}
