import { getFilterById } from "../../constants/filters";
import type {
  CameraCaptureResult,
  CapturedPhotoInfo,
} from "../../types/camera";
import type { CapturedEntityMetadata } from "../../types/paranormalEntity";
import { buildPhotoCaptureFeedback } from "../../utils/faceEffectLabels";
import { measureCaptureStage } from "../captureTiming";
import { saveMediaToGallery } from "../media-library/mediaLibraryService";
import { deleteTempFileQuietly } from "../skia-photo/skiaDataLoader";
import {
  applyDarkFilterToPhoto,
  type ApplyDarkFilterOptions,
} from "../skia-photo/skiaFilterService";
import { isLiveFaceFreshEnough } from "../../utils/liveFaceAge";
import { saveCapturedPhoto } from "./saveCapturedPhoto";

export async function processCapturedPhoto(
  photo: CameraCaptureResult,
  options: Omit<
    ApplyDarkFilterOptions,
    "photoUri" | "flipHorizontal" | "fallbackFace" | "knownFace"
  >,
  onPhase: (phase: "processing" | "saving") => void,
): Promise<{ photo: CapturedPhotoInfo; message: string }> {
  let faceEffectApplied = false;
  let entityMetadata: CapturedEntityMetadata | null = null;
  const { uri, filterError } = await saveCapturedPhoto(photo.uri, {
    process: async () => {
      onPhase("processing");
      const processed = await measureCaptureStage("photo.filter", () =>
        applyDarkFilterToPhoto({
          ...options,
          photoUri: photo.uri,
          flipHorizontal: photo.flipHorizontal ?? false,
          fallbackFace: photo.liveFace ?? null,
          knownFace: isLiveFaceFreshEnough(photo) ? photo.liveFace : null,
        }),
      );
      faceEffectApplied = processed.faceEffectApplied;
      entityMetadata = processed.entityMetadata ?? null;
      return processed.uri;
    },
    save: (output) => {
      onPhase("saving");
      return measureCaptureStage("photo.gallery", () =>
        saveMediaToGallery(output),
      );
    },
    deleteTemp: deleteTempFileQuietly,
  });
  if (filterError) console.error("Photo filter:", filterError);
  const filterId = filterError ? "original" : options.filterId;
  const intensity = filterError ? 0 : (options.intensity ?? 1);
  const { captureLabel, toastMessage } = buildPhotoCaptureFeedback({
    filterId,
    filterName: getFilterById(filterId).name,
    filterIntensity: intensity,
    faceEffect: filterError ? "off" : (options.faceEffect ?? "off"),
    faceEffectApplied: !filterError && faceEffectApplied,
  });
  const appliedFaceEffect =
    !filterError && faceEffectApplied ? (options.faceEffect ?? "off") : "off";
  return {
    photo: {
      uri,
      filterId,
      intensity,
      showParanormalOverlay:
        !filterError && (options.showParanormalOverlay ?? true),
      filterName: captureLabel,
      entity: filterError ? null : entityMetadata,
      faceEffect: appliedFaceEffect,
    },
    message: filterError
      ? "LA MALDICIÓN FALLÓ: SE GUARDÓ LA FOTO ORIGINAL"
      : toastMessage,
  };
}
