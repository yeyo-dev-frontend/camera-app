import { DEFAULT_SCENE_PROFILES } from "../../constants/theme";
import type {
  CameraSettingsResponse,
  RemoteCameraSettings,
  SceneProfile,
} from "../../types/camera";
import { fetchJsonWithTimeout } from "./httpClient";

export interface CameraSettingsApiResponse {
  readonly settings?: RemoteCameraSettings | null;
  readonly profiles?: SceneProfile[];
}

export async function fetchCameraSettings(): Promise<CameraSettingsResponse> {
  try {
    const data = await fetchJsonWithTimeout<CameraSettingsApiResponse>(
      "/api/camera-settings",
    );
    return {
      settings: data?.settings || null,
      profiles: data?.profiles || DEFAULT_SCENE_PROFILES,
    };
  } catch {
    return {
      settings: null,
      profiles: DEFAULT_SCENE_PROFILES,
    };
  }
}

export async function syncCameraSettings(
  partialSettings: RemoteCameraSettings = {},
): Promise<CameraSettingsApiResponse | null> {
  try {
    return await fetchJsonWithTimeout<CameraSettingsApiResponse>(
      "/api/camera-settings",
      {
        method: "PUT",
        body: JSON.stringify(partialSettings),
      },
    );
  } catch {
    return null;
  }
}
