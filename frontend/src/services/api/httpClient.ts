import {
  API_BASE_URL,
  API_TIMEOUT_MS,
  FALLBACK_API_BASE_URL,
} from "../../config/env";

export async function fetchFromUrl<T = unknown>(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = API_TIMEOUT_MS,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJsonWithTimeout<T = unknown>(
  path: string,
  options: RequestInit = {},
  timeoutMs: number = API_TIMEOUT_MS,
): Promise<T> {
  try {
    return await fetchFromUrl<T>(`${API_BASE_URL}${path}`, options, timeoutMs);
  } catch (err) {
    if (API_BASE_URL !== FALLBACK_API_BASE_URL) {
      return await fetchFromUrl<T>(
        `${FALLBACK_API_BASE_URL}${path}`,
        options,
        timeoutMs,
      );
    }
    throw err;
  }
}
