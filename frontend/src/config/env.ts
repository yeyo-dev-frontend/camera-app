import Constants from "expo-constants";

const LOCAL_API_URL = "http://localhost:3000";

function isRemoteUrl(url: string | undefined): url is string {
  return !!url && !/localhost|127\.0\.0\.1/.test(url);
}

// Release builds (APK/AAB) have no Metro host and no backend on the phone.
// Unless EXPO_PUBLIC_API_URL points to a public server, they run offline:
// no request is made and the app uses its local presets and reports.
function resolveApiBaseUrl(): string | null {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (isRemoteUrl(configured)) return configured.replace(/\/+$/, "");
  if (!__DEV__) return null;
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
  return (configured || LOCAL_API_URL).replace(/\/+$/, "");
}

export const API_BASE_URL: string | null = resolveApiBaseUrl();
export const FALLBACK_API_BASE_URL: string | null = __DEV__
  ? LOCAL_API_URL
  : null;
export const APP_ENV: string = process.env.EXPO_PUBLIC_ENV || "development";
export const API_TIMEOUT_MS = 4500;
