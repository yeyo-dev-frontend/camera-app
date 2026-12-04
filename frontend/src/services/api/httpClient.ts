import {
  API_BASE_URL,
  API_TIMEOUT_MS,
  FALLBACK_API_BASE_URL,
} from "../../config/env";
import { createJsonTransport, requestJson } from "./jsonTransport";

export async function fetchFromUrl<T = unknown>(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = API_TIMEOUT_MS,
): Promise<T> {
  return requestJson<T>(url, options, timeoutMs);
}

export const fetchJsonWithTimeout = createJsonTransport({
  baseUrl: API_BASE_URL,
  fallbackUrl: FALLBACK_API_BASE_URL,
  timeoutMs: API_TIMEOUT_MS,
});
