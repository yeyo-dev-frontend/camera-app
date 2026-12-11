import { useCallback, type RefObject } from "react";

import {
  CAMERA_MODES,
  MODE_SWITCH_DELAY_MS,
  PHOTO_QUALITY_CONFIG,
} from "../../constants/theme";
import { backgroundCaptureQueue } from "../../services/capture/backgroundCaptureQueue";
import { measureCaptureStage } from "../../services/captureTiming";
import { hapticsService } from "../../services/haptics/hapticsService";
import { ensureGalleryWriteAccess } from "../../services/media-library/mediaLibraryService";
import { deleteTempFileQuietly } from "../../services/skia-photo/skiaDataLoader";
import { processCapturedPhoto } from "../../services/photo/processCapturedPhoto";
import type { CapturePhase } from "../../types/capture";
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
  readonly setCapturePhase: (phase: CapturePhase) => void;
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
    showToast(`ALGO APARECERÁ EN ${remaining}…`);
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
  setCapturePhase,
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
    } = runtimeRef.current;
    if (!cameraRef.current || isRecording || isBusy) return;
    const requestedAt = Date.now();
    runtimeRef.current.isBusy = true;
    try {
      setIsBusy(true);
      setCapturePhase("preparing");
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
        setCapturePhase("countdown");
        await runShutterCountdown(timerSeconds, showToast);
      }
      const qualityCfg =
        PHOTO_QUALITY_CONFIG[photoQuality] || PHOTO_QUALITY_CONFIG.high;
      const camera = cameraRef.current;
      if (!camera?.takePictureAsync) {
        throw new Error("La cámara de foto no está disponible.");
      }
      setCapturePhase("capturing");
      triggerShutterBlink();
      const photo = await measureCaptureStage("photo.sensor", () =>
        camera.takePictureAsync!({
          quality: qualityCfg.sensorQuality,
          requestedAt,
        }),
      );
      if (!photo?.uri) return;

      const develop = async (onPhase?: (phase: CapturePhase) => void) => {
        try {
          const result = await processCapturedPhoto(
            photo,
            {
              filterId: activeFilterId,
              intensity: filterIntensity,
              faceEffect,
              showParanormalOverlay,
              photoQuality,
            },
            onPhase ?? (() => {}),
          );
          // Read the latest thumb at completion: earlier jobs may have replaced it.
          const previous = runtimeRef.current.lastPhoto;
          if (previous?.uri && previous.uri !== result.photo.uri) {
            deleteTempFileQuietly(previous.uri);
          }
          setLastPhoto(result.photo);
          runtimeRef.current.lastPhoto = result.photo;
          showToast(result.message);
        } catch (error) {
          console.error("Error al revelar la foto:", error);
          showToast("EL ESPÍRITU ESCAPÓ: INTÉNTALO DE NUEVO");
        }
      };
      // Free the shutter immediately; the curse is developed in the background
      // unless too many shots are already waiting (protects RAM and heat).
      if (backgroundCaptureQueue.isSaturated()) {
        await backgroundCaptureQueue.run(() => develop(setCapturePhase));
      } else {
        void backgroundCaptureQueue.run(() => develop());
      }
    } catch (error) {
      console.error("Error al tomar la foto:", error);
      showToast("EL ESPÍRITU ESCAPÓ: INTÉNTALO DE NUEVO");
    } finally {
      runtimeRef.current.isBusy = false;
      setIsBusy(false);
      setCapturePhase("idle");
    }
  }, [
    cameraRef,
    runtimeRef,
    modeRef,
    setMode,
    setIsBusy,
    setCapturePhase,
    setLastPhoto,
    onCameraReadyChange,
    waitForCamera,
    triggerShutterBlink,
    showToast,
  ]);
}
