import type {
  CameraSceneProfile,
  CameraSettings,
  FlashMode,
  PhotoQuality,
  TimerSeconds,
} from "../types/domain.ts";

const VALID_FLASH: ReadonlySet<FlashMode> = new Set(["off", "on", "auto"]);
const VALID_TIMERS: ReadonlySet<TimerSeconds> = new Set([0, 3, 5]);
const VALID_QUALITIES: ReadonlySet<PhotoQuality> = new Set([
  "standard",
  "high",
  "max",
]);

function isValidFlash(value: unknown): value is FlashMode {
  return typeof value === "string" && VALID_FLASH.has(value as FlashMode);
}

function isValidTimer(value: unknown): value is TimerSeconds {
  return typeof value === "number" && VALID_TIMERS.has(value as TimerSeconds);
}

function isValidQuality(value: unknown): value is PhotoQuality {
  return (
    typeof value === "string" && VALID_QUALITIES.has(value as PhotoQuality)
  );
}

function parseBoundedNumber(
  value: unknown,
  min: number,
  max: number,
  decimals: number,
): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < min ||
    value > max
  ) {
    return null;
  }
  return Number(value.toFixed(decimals));
}

export function sanitizeCameraSettingsUpdate(
  current: CameraSettings,
  partial: Partial<Record<keyof CameraSettings, unknown>>,
  profiles: readonly CameraSceneProfile[],
): CameraSettings {
  const safePartial =
    partial && typeof partial === "object" && !Array.isArray(partial)
      ? partial
      : {};
  const next: CameraSettings = { ...current };

  if (isValidFlash(safePartial.flash)) next.flash = safePartial.flash;
  if (typeof safePartial.enableTorch === "boolean") {
    next.enableTorch = safePartial.enableTorch;
  }
  if (isValidTimer(safePartial.timerSeconds)) {
    next.timerSeconds = safePartial.timerSeconds;
  }
  if (isValidQuality(safePartial.photoQuality)) {
    next.photoQuality = safePartial.photoQuality;
  }

  const nextZoom = parseBoundedNumber(safePartial.zoom, 1, 5, 2);
  if (nextZoom !== null) next.zoom = nextZoom;

  const nextExposure = parseBoundedNumber(safePartial.exposureBias, -2, 2, 1);
  if (nextExposure !== null) next.exposureBias = nextExposure;

  if (typeof safePartial.showFilterBar === "boolean") {
    next.showFilterBar = safePartial.showFilterBar;
  }
  if (typeof safePartial.showParanormalOverlay === "boolean") {
    next.showParanormalOverlay = safePartial.showParanormalOverlay;
  }
  if (typeof safePartial.showGuides === "boolean") {
    next.showGuides = safePartial.showGuides;
  }
  if (typeof safePartial.mirrorFront === "boolean") {
    next.mirrorFront = safePartial.mirrorFront;
  }
  if (
    typeof safePartial.activeProfileId === "string" &&
    profiles.some((profile) => profile.id === safePartial.activeProfileId)
  ) {
    next.activeProfileId = safePartial.activeProfileId;
  }

  return next;
}
