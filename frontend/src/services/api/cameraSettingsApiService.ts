import { DEFAULT_SCENE_PROFILES } from "../../constants/theme";
import type {
  CameraSettingsResponse,
  RemoteCameraSettings,
  SceneProfile,
} from "../../types/camera";
import { fetchJsonWithTimeout } from "./httpClient";
import { createSettingsSyncQueue } from "./settingsSyncQueue";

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

const enqueueSettings = createSettingsSyncQueue<
  RemoteCameraSettings,
  CameraSettingsApiResponse
>((partialSettings) =>
  fetchJsonWithTimeout<CameraSettingsApiResponse>("/api/camera-settings", {
    method: "PUT",
    body: JSON.stringify(partialSettings),
  }),
);

export function syncCameraSettings(
  partialSettings: RemoteCameraSettings = {},
): Promise<CameraSettingsApiResponse | null> {
  return enqueueSettings(partialSettings);
}
