import type { Context } from "hono";

import type { ErrorResponse } from "../types/domain.ts";

export type ParsedJsonObjectResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly response: Response };

export async function parseJsonObjectBody<T extends object>(
  c: Context,
  invalidObjectMessage: string,
  parseErrorMessage: string,
): Promise<ParsedJsonObjectResult<T>> {
  try {
    const body: unknown = await c.req.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      const errorResponse: ErrorResponse = { error: invalidObjectMessage };
      return { ok: false, response: c.json(errorResponse, 400) };
    }
    return { ok: true, data: body as T };
  } catch {
    const errorResponse: ErrorResponse = { error: parseErrorMessage };
    return { ok: false, response: c.json(errorResponse, 400) };
  }
}
