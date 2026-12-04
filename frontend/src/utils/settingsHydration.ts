import type { RemoteCameraSettings } from "../types/camera";

// A response started on mount may arrive after the user has changed controls.
// Hydrate only untouched fields, including edits back to their default value.
export function selectUntouchedSettings(
  settings: RemoteCameraSettings,
  changedKeys: ReadonlySet<keyof RemoteCameraSettings>,
): RemoteCameraSettings {
  return Object.fromEntries(
    Object.entries(settings).filter(
      ([key]) => !changedKeys.has(key as keyof RemoteCameraSettings),
    ),
  );
}
