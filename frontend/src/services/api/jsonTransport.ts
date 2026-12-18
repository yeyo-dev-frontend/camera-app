export class HttpResponseError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`HTTP ${status}`);
    this.name = "HttpResponseError";
    this.status = status;
  }
}

export class OfflineModeError extends Error {
  constructor() {
    super("No backend configured (offline mode)");
    this.name = "OfflineModeError";
  }
}

export interface JsonTransportOptions {
  /** null = offline: every request fails at once so callers use local fallbacks. */
  readonly baseUrl: string | null;
  readonly fallbackUrl?: string | null;
  readonly timeoutMs: number;
  readonly fetchImpl?: typeof fetch;
}

export async function requestJson<T>(
  url: string,
  options: RequestInit,
  timeoutMs: number,
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  const controller = new AbortController();
  const callerSignal = options.signal;
  const cancel = () => controller.abort(callerSignal?.reason);
  if (callerSignal?.aborted) cancel();
  else callerSignal?.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs));
  try {
    const headers = new Headers(options.headers);
    if (!headers.has("Content-Type") && options.body != null) {
      headers.set("Content-Type", "application/json");
    }
    const response = await fetchImpl(url, {
      ...options,
      headers,
      signal: controller.signal,
    });
    if (!response.ok) throw new HttpResponseError(response.status);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener("abort", cancel);
  }
}

// One overall deadline for both endpoints. HTTP/JSON errors already reached a
// server and must not be replayed against a different one.
export function createJsonTransport({
  baseUrl,
  fallbackUrl,
  timeoutMs,
  fetchImpl = fetch,
}: JsonTransportOptions) {
  return async function fetchJson<T>(
    path: string,
    options: RequestInit = {},
    budgetMs: number = timeoutMs,
  ): Promise<T> {
    if (!baseUrl) throw new OfflineModeError();
    const fallback =
      fallbackUrl && fallbackUrl !== baseUrl ? fallbackUrl : null;
    const deadline = Date.now() + budgetMs;
    try {
      return await requestJson<T>(
        `${baseUrl}${path}`,
        options,
        fallback ? budgetMs / 2 : budgetMs,
        fetchImpl,
      );
    } catch (error) {
      const remaining = deadline - Date.now();
      if (
        !fallback ||
        remaining <= 0 ||
        options.signal?.aborted ||
        error instanceof HttpResponseError ||
        error instanceof SyntaxError
      )
        throw error;
      return requestJson<T>(
        `${fallback}${path}`,
        options,
        remaining,
        fetchImpl,
      );
    }
  };
}
