import Constants from "expo-constants";

function resolveApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured && !configured.includes("localhost")) {
    return configured.replace(/\/+$/, "");
  }
  const hostUri =
    Constants?.expoConfig?.hostUri ||
    (
      Constants as unknown as {
        manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } };
      }
    )?.manifest2?.extra?.expoGo?.debuggerHost;
  if (hostUri && typeof hostUri === "string") {
    const host = hostUri.split(":")[0];
    if (host && host !== "localhost" && host !== "127.0.0.1") {
      return `http://${host}:3000`;
    }
  }
  return (configured || "http://localhost:3000").replace(/\/+$/, "");
}

export const API_BASE_URL: string = resolveApiBaseUrl();
export const FALLBACK_API_BASE_URL = "http://localhost:3000";
export const APP_ENV: string = process.env.EXPO_PUBLIC_ENV || "development";
export const API_TIMEOUT_MS = 4500;
