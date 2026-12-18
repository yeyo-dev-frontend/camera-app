import type { RemoteCameraSettings } from "../../types/camera";

// Settings the backend used to remember. The torch is left out on purpose so
// the app never opens with the flashlight already on.
const PERSISTED_KEYS = [
  "flash",
  "timerSeconds",
  "photoQuality",
  "zoom",
  "exposureBias",
  "showFilterBar",
  "showParanormalOverlay",
  "showGuides",
  "mirrorFront",
  "activeProfileId",
] as const satisfies readonly (keyof RemoteCameraSettings)[];

const FLASH = new Set(["off", "on", "auto"]);
const QUALITY = new Set(["standard", "high", "max"]);
const TIMERS = new Set([0, 3, 5]);

function validValue(key: (typeof PERSISTED_KEYS)[number], value: unknown) {
  switch (key) {
    case "flash":
      return typeof value === "string" && FLASH.has(value);
    case "photoQuality":
      return typeof value === "string" && QUALITY.has(value);
    case "timerSeconds":
      return typeof value === "number" && TIMERS.has(value);
    case "zoom":
    case "exposureBias":
      return typeof value === "number" && Number.isFinite(value);
    case "activeProfileId":
      return typeof value === "string" && value.length > 0 && value.length < 64;
    default:
      return typeof value === "boolean";
  }
}

export function sanitizeStoredSettings(raw: unknown): RemoteCameraSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const source = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of PERSISTED_KEYS) {
    if (Object.hasOwn(source, key) && validValue(key, source[key])) {
      out[key] = source[key];
    }
  }
  return out as RemoteCameraSettings;
}

export function mergeStoredSettings(
  current: RemoteCameraSettings,
  patch: RemoteCameraSettings,
): RemoteCameraSettings {
  return sanitizeStoredSettings({ ...current, ...patch });
}

export function parseStoredSettings(text: string | null): RemoteCameraSettings {
  if (!text) return {};
  try {
    return sanitizeStoredSettings(JSON.parse(text));
  } catch {
    return {};
  }
}
