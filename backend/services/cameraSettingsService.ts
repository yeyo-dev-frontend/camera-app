import {
  CAMERA_SCENE_PROFILES,
  DEFAULT_CAMERA_SETTINGS,
} from "../constants/cameraSceneProfiles.ts";
import type {
  CameraSceneProfile,
  CameraSettings,
  CameraSettingsPayload,
} from "../types/domain.ts";
import { sanitizeCameraSettingsUpdate } from "./cameraSettingsValidator.ts";

export { CAMERA_SCENE_PROFILES, DEFAULT_CAMERA_SETTINGS };

export class CameraSettingsService {
  private currentSettings: CameraSettings;
  private readonly profiles: readonly CameraSceneProfile[];

  public constructor(
    initialSettings: CameraSettings = { ...DEFAULT_CAMERA_SETTINGS },
    profiles: readonly CameraSceneProfile[] = CAMERA_SCENE_PROFILES,
  ) {
    this.currentSettings = { ...initialSettings };
    this.profiles = profiles;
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
    this.currentSettings = sanitizeCameraSettingsUpdate(
      this.currentSettings,
      partial,
      this.profiles,
    );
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
