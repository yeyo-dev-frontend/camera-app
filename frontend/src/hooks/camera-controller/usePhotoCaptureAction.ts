import { useCallback, type RefObject } from "react";

import { getFilterById } from "../../constants/filters";
import {
  CAMERA_MODES,
  MODE_SWITCH_DELAY_MS,
  PHOTO_QUALITY_CONFIG,
} from "../../constants/theme";
import { measureCaptureStage } from "../../services/captureTiming";
import { hapticsService } from "../../services/haptics/hapticsService";
import {
  ensureGalleryWriteAccess,
  saveMediaToGallery,
} from "../../services/media-library/mediaLibraryService";
import { deleteTempFileQuietly } from "../../services/skia-photo/skiaDataLoader";
import { applyDarkFilterToPhoto } from "../../services/skia-photo/skiaFilterService";
import type {
  CameraControllerHandle,
  CameraMode,
  CameraRuntimeSnapshot,
  CapturedPhotoInfo,
} from "../../types/camera";
import { buildPhotoCaptureFeedback } from "../../utils/faceEffectLabels";

export interface UsePhotoCaptureActionParams {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly runtimeRef: RefObject<CameraRuntimeSnapshot>;
  readonly modeRef: RefObject<CameraMode>;
  readonly setMode: (mode: CameraMode) => void;
  readonly setIsBusy: (busy: boolean) => void;
  readonly setLastPhoto: (photo: CapturedPhotoInfo | null) => void;
  readonly onCameraReadyChange: (ready: boolean) => void;
  readonly waitForCamera: () => Promise<void>;
  readonly triggerShutterBlink: () => void;
  readonly showToast: (message: string) => void;
}

async function runShutterCountdown(
  seconds: number,
  showToast: (message: string) => void,
): Promise<void> {
  for (let remaining = seconds; remaining > 0; remaining -= 1) {
    showToast(`DISPARO EN ${remaining}S`);
    hapticsService.selection();
    await new Promise((r) => setTimeout(r, 1000));
  }
}

export function usePhotoCaptureAction({
  cameraRef,
  runtimeRef,
  modeRef,
  setMode,
  setIsBusy,
  setLastPhoto,
  onCameraReadyChange,
  waitForCamera,
  triggerShutterBlink,
  showToast,
}: UsePhotoCaptureActionParams): () => Promise<void> {
  return useCallback(async () => {
    const {
      isRecording,
      isBusy,
      activeFilterId = "abismo",
      filterIntensity = 1,
      faceEffect = "off",
      showParanormalOverlay = true,
      timerSeconds = 0,
      photoQuality = "high",
      lastPhoto,
    } = runtimeRef.current;
    if (!cameraRef.current || isRecording || isBusy) return;
    runtimeRef.current.isBusy = true;
    try {
      setIsBusy(true);
      if (!(await ensureGalleryWriteAccess())) return;
      hapticsService.mediumImpact();
      if (modeRef.current !== CAMERA_MODES.PICTURE) {
        onCameraReadyChange(false);
        setMode(CAMERA_MODES.PICTURE);
        modeRef.current = CAMERA_MODES.PICTURE;
        await new Promise((r) => setTimeout(r, MODE_SWITCH_DELAY_MS));
      }
      await measureCaptureStage("photo.ready", waitForCamera);
      if (timerSeconds > 0) {
        await runShutterCountdown(timerSeconds, showToast);
      }
      const qualityCfg =
        PHOTO_QUALITY_CONFIG[photoQuality] || PHOTO_QUALITY_CONFIG.high;
      const camera = cameraRef.current;
      if (!camera?.takePictureAsync) {
        throw new Error("La cámara de foto no está disponible.");
      }
      triggerShutterBlink();
      const photo = await measureCaptureStage("photo.sensor", () =>
        camera.takePictureAsync!({ quality: qualityCfg.sensorQuality }),
      );
      if (!photo?.uri) return;

      const selected = getFilterById(activeFilterId);
      const processedUri = await measureCaptureStage("photo.filter", () =>
        applyDarkFilterToPhoto({
          photoUri: photo.uri,
          filterId: activeFilterId,
          intensity: filterIntensity,
          faceEffect,
          fallbackFace: photo.liveFace ?? null,
          showParanormalOverlay,
          flipHorizontal: photo.flipHorizontal ?? false,
          photoQuality,
        }),
      );
      await measureCaptureStage("photo.gallery", () =>
        saveMediaToGallery(processedUri),
      );
      if (processedUri !== photo.uri) deleteTempFileQuietly(photo.uri);
      if (lastPhoto?.uri && lastPhoto.uri !== processedUri) {
        deleteTempFileQuietly(lastPhoto.uri);
      }
      const { captureLabel, toastMessage } = buildPhotoCaptureFeedback({
        filterId: activeFilterId,
        filterName: selected.name,
        filterIntensity,
        faceEffect,
      });
      setLastPhoto({
        uri: processedUri,
        filterId: activeFilterId,
        intensity: filterIntensity,
        showParanormalOverlay,
        filterName: captureLabel,
      });
      showToast(toastMessage);
    } catch (error) {
      console.error("Error al tomar la foto:", error);
      showToast("ERROR AL CAPTURAR IMAGEN");
    } finally {
      runtimeRef.current.isBusy = false;
      setIsBusy(false);
    }
  }, [
    cameraRef,
    runtimeRef,
    modeRef,
    setMode,
    setIsBusy,
    setLastPhoto,
    onCameraReadyChange,
    waitForCamera,
    triggerShutterBlink,
    showToast,
  ]);
}
