import { useCallback, type RefObject } from "react";

import { getFilterById } from "../../constants/filters";
import {
  CAMERA_MODES,
  MODE_SWITCH_DELAY_MS,
  PHOTO_QUALITY_CONFIG,
} from "../../constants/theme";
import { hapticsService } from "../../services/haptics/hapticsService";
import { measureCaptureStage } from "../../services/captureTiming";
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
    if (!cameraRef.current?.takePictureAsync || isRecording || isBusy) return;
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
        for (let remaining = timerSeconds; remaining > 0; remaining -= 1) {
          showToast(`DISPARO EN ${remaining}S`);
          hapticsService.selection();
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
      const qualityCfg =
        PHOTO_QUALITY_CONFIG[photoQuality] || PHOTO_QUALITY_CONFIG.high;
      triggerShutterBlink();
      const camera = cameraRef.current;
      const photo = await measureCaptureStage("photo.sensor", () =>
        camera.takePictureAsync!({
          quality: qualityCfg.sensorQuality,
        }),
      );
      if (photo?.uri) {
        const selected = getFilterById(activeFilterId);
        const processedUri = await measureCaptureStage("photo.filter", () =>
          applyDarkFilterToPhoto({
            photoUri: photo.uri,
            filterId: activeFilterId,
            intensity: filterIntensity,
            faceEffect,
            showParanormalOverlay,
            flipHorizontal: photo.flipHorizontal ?? false,
            photoQuality,
          }),
        );
        await measureCaptureStage("photo.gallery", () =>
          saveMediaToGallery(processedUri),
        );
        if (processedUri !== photo.uri) deleteTempFileQuietly(photo.uri);
        if (lastPhoto?.uri && lastPhoto.uri !== processedUri)
          deleteTempFileQuietly(lastPhoto.uri);
        const faceLabel =
          faceEffect === "possessed"
            ? "POSEÍDO"
            : faceEffect === "smile"
              ? "SONRISA"
              : faceEffect === "wraith"
                ? "ESPECTRO"
                : null;
        const captureLabel =
          activeFilterId === "original"
            ? (faceLabel ?? selected.name)
            : faceLabel
              ? `${selected.name} · ${faceLabel}`
              : `${selected.name} ${Math.round(filterIntensity * 100)}%`;
        setLastPhoto({
          uri: processedUri,
          filterId: activeFilterId,
          intensity: filterIntensity,
          showParanormalOverlay,
          filterName: captureLabel,
        });
        showToast(
          activeFilterId === "original"
            ? faceLabel
              ? `${faceLabel} FACIAL GUARDADO`
              : "FOTO ORIGINAL GUARDADA"
            : faceLabel
              ? `${selected.name} + ${faceLabel} GUARDADO`
              : `FILTRO ${selected.name} GUARDADO`,
        );
      }
    } catch (error) {
      console.error("Error al tomar la foto:", error);
      showToast("ERROR AL CAPTURAR IMAGEN");
    } finally {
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
