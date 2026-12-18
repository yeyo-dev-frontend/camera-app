import { File, Paths } from "expo-file-system";

import type { RemoteCameraSettings } from "../../types/camera";
import {
  mergeStoredSettings,
  parseStoredSettings,
} from "./localSettingsCodec";

// Camera settings saved on the phone, so they survive app restarts without
// a backend. Writes are serialized; the latest merged state always wins.
const FILE_NAME = "camera-settings.json";

let cache: RemoteCameraSettings | null = null;
let writeChain: Promise<void> = Promise.resolve();

function settingsFile(): File {
  return new File(Paths.document, FILE_NAME);
}

export async function loadLocalSettings(): Promise<RemoteCameraSettings> {
  if (cache) return cache;
  try {
    const file = settingsFile();
    cache = file.exists ? parseStoredSettings(await file.text()) : {};
  } catch {
    cache = {};
  }
  return cache;
}

export function saveLocalSettings(
  patch: RemoteCameraSettings,
): Promise<void> {
  writeChain = writeChain.then(async () => {
    const next = mergeStoredSettings(await loadLocalSettings(), patch);
    cache = next;
    try {
      const file = settingsFile();
      if (!file.exists) file.create({ intermediates: true });
      await file.write(JSON.stringify(next));
    } catch {
      // Storage full or unavailable: keep the in-memory copy for this session.
    }
  });
  return writeChain;
}
