import type { ApiErrorEnvelope } from "@/types/domain";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export async function apiRequest<T>(
  input: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(input, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      "Unable to reach the WorkSphere server. Check your connection and try again.",
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errBody = payload as Partial<ApiErrorEnvelope> | null;
    if (errBody?.error) {
      throw new ApiClientError(
        response.status,
        errBody.error.code,
        errBody.error.message,
        errBody.error.fieldErrors,
      );
    }
    throw new ApiClientError(
      response.status,
      "REQUEST_FAILED",
      "The request could not be completed. Please try again.",
    );
  }

  return payload as T;
}
