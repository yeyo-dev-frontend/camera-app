import type { VideoEffect } from "../../types/camera";

export interface SaveRecordedVideoDependencies {
  readonly exportNightshot: (uri: string) => Promise<string>;
  readonly saveMedia: (uri: string) => Promise<unknown>;
  readonly deleteTemp: (uri: string) => void;
}

export interface SaveRecordedVideoResult {
  readonly filterError: unknown;
}

// Keep the original until the gallery confirms a successful save.
export async function saveRecordedVideo(
  uri: string,
  effect: VideoEffect | string,
  { exportNightshot, saveMedia, deleteTemp }: SaveRecordedVideoDependencies,
): Promise<SaveRecordedVideoResult> {
  let outputUri = uri;
  let filterError: unknown = null;
  if (effect === "night") {
    try {
      outputUri = await exportNightshot(uri);
      if (!outputUri || outputUri === uri)
        throw new Error("Nightshot no generó un vídeo nuevo.");
    } catch (error) {
      filterError = error;
      outputUri = uri;
    }
  }
  try {
    await saveMedia(outputUri);
  } catch (error) {
    if (outputUri !== uri) deleteTemp(outputUri);
    throw error;
  }
  if (outputUri !== uri) deleteTemp(outputUri);
  deleteTemp(uri);
  return { filterError };
}
