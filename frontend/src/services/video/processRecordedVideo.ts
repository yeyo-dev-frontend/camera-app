import type { VideoEffect } from "../../types/camera";
import { measureCaptureStage } from "../captureTiming";
import { saveMediaToGallery } from "../media-library/mediaLibraryService";
import { deleteTempFileQuietly } from "../skia-photo/skiaDataLoader";
import { exportNightshot } from "./nightshotService";
import { saveRecordedVideo } from "./saveRecordedVideo";

export type VideoProcessingPhase = "processing" | "saving";

// Production adapter: hooks own UI state; this module owns native I/O and timing.
export function processRecordedVideo(
  uri: string,
  effect: VideoEffect,
  onPhase?: (phase: VideoProcessingPhase) => void,
) {
  return saveRecordedVideo(uri, effect, {
    exportNightshot: (source) => {
      onPhase?.("processing");
      return measureCaptureStage("video.nightshot", () =>
        exportNightshot(source),
      );
    },
    saveMedia: (output) => {
      onPhase?.("saving");
      return measureCaptureStage("video.gallery", () =>
        saveMediaToGallery(output),
      );
    },
    deleteTemp: deleteTempFileQuietly,
  });
}
