import {
  CAMERA_SCENE_PROFILES,
  DEFAULT_CAMERA_SETTINGS,
} from "../constants/cameraSceneProfiles.ts";
import type {
  CameraSceneProfile,
  CameraSettings,
  CameraSettingsPayload,
  FlashMode,
  PhotoQuality,
  TimerSeconds,
} from "../types/domain.ts";

export { CAMERA_SCENE_PROFILES, DEFAULT_CAMERA_SETTINGS };

export class CameraSettingsService {
  private static readonly VALID_FLASH: ReadonlySet<FlashMode> = new Set([
    "off",
    "on",
    "auto",
  ]);
  private static readonly VALID_TIMERS: ReadonlySet<TimerSeconds> = new Set([
    0, 3, 5,
  ]);
  private static readonly VALID_QUALITIES: ReadonlySet<PhotoQuality> = new Set([
    "standard",
    "high",
    "max",
  ]);

  private currentSettings: CameraSettings;
  private readonly profiles: readonly CameraSceneProfile[];

  public constructor(
    initialSettings: CameraSettings = { ...DEFAULT_CAMERA_SETTINGS },
    profiles: readonly CameraSceneProfile[] = CAMERA_SCENE_PROFILES,
  ) {
    this.currentSettings = { ...initialSettings };
    this.profiles = profiles;
  }

  private isValidFlash(value: unknown): value is FlashMode {
    return (
      typeof value === "string" &&
      CameraSettingsService.VALID_FLASH.has(value as FlashMode)
    );
  }

  private isValidTimer(value: unknown): value is TimerSeconds {
    return (
      typeof value === "number" &&
      CameraSettingsService.VALID_TIMERS.has(value as TimerSeconds)
    );
  }

  private isValidQuality(value: unknown): value is PhotoQuality {
    return (
      typeof value === "string" &&
      CameraSettingsService.VALID_QUALITIES.has(value as PhotoQuality)
    );
  }

  public getSettingsPayload(): CameraSettingsPayload {
    return {
      settings: { ...this.currentSettings },
      profiles: this.profiles,
      updatedAt: new Date().toISOString(),
    };
  }

  public updateSettingsPayload(
    partial: Partial<Record<keyof CameraSettings, unknown>> = {},
  ): CameraSettingsPayload {
    const next: CameraSettings = { ...this.currentSettings };

    if (this.isValidFlash(partial.flash)) {
      next.flash = partial.flash;
    }
    if (typeof partial.enableTorch === "boolean") {
      next.enableTorch = partial.enableTorch;
    }
    if (this.isValidTimer(partial.timerSeconds)) {
      next.timerSeconds = partial.timerSeconds;
    }
    if (this.isValidQuality(partial.photoQuality)) {
      next.photoQuality = partial.photoQuality;
    }
    if (
      typeof partial.zoom === "number" &&
      Number.isFinite(partial.zoom) &&
      partial.zoom >= 1 &&
      partial.zoom <= 5
    ) {
      next.zoom = Number(partial.zoom.toFixed(2));
    }
    if (
      typeof partial.exposureBias === "number" &&
      Number.isFinite(partial.exposureBias) &&
      partial.exposureBias >= -2 &&
      partial.exposureBias <= 2
    ) {
      next.exposureBias = Number(partial.exposureBias.toFixed(1));
    }
    if (typeof partial.showFilterBar === "boolean") {
      next.showFilterBar = partial.showFilterBar;
    }
    if (typeof partial.showParanormalOverlay === "boolean") {
      next.showParanormalOverlay = partial.showParanormalOverlay;
    }
    if (typeof partial.showGuides === "boolean") {
      next.showGuides = partial.showGuides;
    }
    if (typeof partial.mirrorFront === "boolean") {
      next.mirrorFront = partial.mirrorFront;
    }
    if (typeof partial.activeProfileId === "string") {
      next.activeProfileId = partial.activeProfileId;
    }

    this.currentSettings = next;
    return this.getSettingsPayload();
  }
}

export const cameraSettingsService = new CameraSettingsService();

export function getCameraSettingsPayload(): CameraSettingsPayload {
  return cameraSettingsService.getSettingsPayload();
}

export function updateCameraSettingsPayload(
  partial: Partial<Record<keyof CameraSettings, unknown>> = {},
): CameraSettingsPayload {
  return cameraSettingsService.updateSettingsPayload(partial);
}
