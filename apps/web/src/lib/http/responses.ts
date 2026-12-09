import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import type { ApiErrorEnvelope } from "@/types/domain";

export class DomainError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "DomainError";
    this.status = status;
    this.code = code;
  }
}

export function createErrorResponse(
  status: number,
  code: string,
  message: string,
  fieldErrors?: Record<string, string[]>,
): NextResponse<ApiErrorEnvelope> {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        requestId: crypto.randomUUID(),
        ...(fieldErrors ? { fieldErrors } : {}),
      },
    },
    { status },
  );
}

export function handleApiError(error: unknown): NextResponse<ApiErrorEnvelope> {
  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "_form";
      if (!fieldErrors[key]) {
        fieldErrors[key] = [];
      }
      fieldErrors[key].push(issue.message);
    }
    return createErrorResponse(
      400,
      "VALIDATION_ERROR",
      "One or more fields failed validation.",
      fieldErrors,
    );
  }

  if (error instanceof DomainError) {
    return createErrorResponse(error.status, error.code, error.message);
  }

  // Never expose internal error messages or stack traces to end users.
  return createErrorResponse(
    500,
    "INTERNAL_ERROR",
    "An unexpected error occurred while processing your request.",
  );
}
