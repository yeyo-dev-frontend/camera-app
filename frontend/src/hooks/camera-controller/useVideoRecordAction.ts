import type { PermissionResponse } from "expo-camera";
import { useCallback, useRef, type RefObject } from "react";

import { CAMERA_MODES } from "../../constants/theme";
import { backgroundCaptureQueue } from "../../services/capture/backgroundCaptureQueue";
import { hapticsService } from "../../services/haptics/hapticsService";
import {
  measureCaptureStage,
  startCaptureTimer,
} from "../../services/captureTiming";
import { ensureGalleryWriteAccess } from "../../services/media-library/mediaLibraryService";
import { ensurePermission } from "../../services/permissions/permissionService";
import { ensureNightshotAvailable } from "../../services/video/nightshotService";
import { processRecordedVideo } from "../../services/video/processRecordedVideo";
import type { CapturePhase } from "../../types/capture";
import type {
  CameraControllerHandle,
  CameraMode,
  CameraRuntimeSnapshot,
  VideoEffect,
} from "../../types/camera";

export interface UseVideoRecordActionParams {
  readonly videoMuted: boolean;
  readonly videoEffect: VideoEffect;
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly runtimeRef: RefObject<CameraRuntimeSnapshot>;
  readonly modeRef: RefObject<CameraMode>;
  readonly setMode: (mode: CameraMode) => void;
  readonly setCapturePhase: (phase: CapturePhase) => void;
  readonly setIsBusy: (busy: boolean) => void;
  readonly setIsRecording: (recording: boolean) => void;
  readonly onCameraReadyChange: (ready: boolean) => void;
  readonly waitForCamera: () => Promise<void>;
  readonly getMicPermission: () => Promise<PermissionResponse>;
  readonly requestMicPermission: () => Promise<PermissionResponse>;
  readonly showToast: (message: string) => void;
}

export function useVideoRecordAction({
  videoMuted,
  videoEffect,
  cameraRef,
  runtimeRef,
  modeRef,
  setMode,
  setIsBusy,
  setCapturePhase,
  setIsRecording,
  onCameraReadyChange,
  waitForCamera,
  getMicPermission,
  requestMicPermission,
  showToast,
}: UseVideoRecordActionParams): () => Promise<void> {
  const finishFinalization = useRef<(() => void) | null>(null);
  return useCallback(async () => {
    if (!cameraRef.current || runtimeRef.current.isBusy) return;
    if (runtimeRef.current.isRecording) {
      if (finishFinalization.current) return;
      finishFinalization.current = startCaptureTimer("video.finalize");
      runtimeRef.current.isBusy = true;
      setIsBusy(true);
      hapticsService.lightImpact();
      setCapturePhase("finalizing");
      try {
        if (!cameraRef.current.stopRecording)
          throw new Error("No se puede detener la grabación.");
        await cameraRef.current.stopRecording();
      } catch (error) {
        console.error("Error al detener video:", error);
        finishFinalization.current?.();
        finishFinalization.current = null;
        // The recording promise may already have failed/finalized while stop
        // was pending. Do not overwrite its saving/idle state in that case.
        if (runtimeRef.current.isRecording) {
          setIsBusy(false);
          setCapturePhase("recording");
          showToast("NO SE PUDO DETENER: INTENTA NUEVAMENTE");
        }
      }
      return;
    }
    runtimeRef.current.isBusy = true;
    try {
      setIsBusy(true);
      setCapturePhase("preparing");
      if (videoEffect === "night") {
        try {
          ensureNightshotAvailable();
        } catch (error) {
          showToast(
            error instanceof Error
              ? error.message
              : "OJOS DE LA NOCHE NO DISPONIBLE",
          );
          return;
        }
      }
      if (
        !videoMuted &&
        !(await ensurePermission(
          getMicPermission,
          requestMicPermission,
          "Permite el micrófono para grabar video con sonido.",
        ))
      )
        return;
      if (!(await ensureGalleryWriteAccess())) return;
      hapticsService.heavyImpact();
      if (modeRef.current !== CAMERA_MODES.VIDEO) {
        onCameraReadyChange(false);
        setMode(CAMERA_MODES.VIDEO);
        modeRef.current = CAMERA_MODES.VIDEO;
      }
      if (backgroundCaptureQueue.pending() > 0) {
        // Low-end phones may not afford two video encoders at once.
        setCapturePhase("processing");
        await backgroundCaptureQueue.whenIdle();
      }
      await measureCaptureStage("video.ready", waitForCamera);
      if (!cameraRef.current?.recordAsync) {
        throw new Error("La cámara de vídeo no está disponible.");
      }
      const recordPromise = cameraRef.current.recordAsync();
      runtimeRef.current.isRecording = true;
      runtimeRef.current.isBusy = false;
      setIsRecording(true);
      setCapturePhase("recording");
      setIsBusy(false);
      const video = await recordPromise;
      const doneFinalize = finishFinalization.current;
      finishFinalization.current = null;
      doneFinalize?.();
      runtimeRef.current.isBusy = true;
      runtimeRef.current.isRecording = false;
      setIsBusy(true);
      setIsRecording(false);
      if (video?.uri) {
        const sourceUri = video.uri;
        const effect = videoEffect;
        if (effect === "night")
          showToast("ABRIENDO LOS OJOS DE LA NOCHE… PUEDES SEGUIR");
        const finish = async (onPhase?: (phase: CapturePhase) => void) => {
          try {
            const { filterError } = await processRecordedVideo(
              sourceUri,
              effect,
              onPhase,
            );
            if (filterError) console.error("Nightshot export:", filterError);
            showToast(
              filterError
                ? "LOS OJOS DE LA NOCHE FALLARON: SE GUARDÓ EL VIDEO ORIGINAL"
                : "GRABACIÓN SELLADA EN TU GALERÍA",
            );
          } catch (error) {
            console.error("Error al guardar el video:", error);
            showToast(
              "LA GRABACIÓN SE PERDIÓ EN LA NIEBLA: INTÉNTALO DE NUEVO",
            );
          }
        };
        // Release the camera right away; export/save runs in the background
        // unless too many captures are already waiting.
        if (backgroundCaptureQueue.isSaturated()) {
          await backgroundCaptureQueue.run(() => finish(setCapturePhase));
        } else {
          void backgroundCaptureQueue.run(() => finish());
        }
      }
    } catch (error) {
      console.error("Error al grabar el video:", error);
      showToast("LA GRABACIÓN SE PERDIÓ EN LA NIEBLA: INTÉNTALO DE NUEVO");
    } finally {
      const doneFinalize = finishFinalization.current;
      finishFinalization.current = null;
      doneFinalize?.();
      runtimeRef.current.isRecording = false;
      runtimeRef.current.isBusy = false;
      setIsRecording(false);
      setIsBusy(false);
      setCapturePhase("idle");
    }
  }, [
    videoMuted,
    videoEffect,
    cameraRef,
    runtimeRef,
    modeRef,
    setMode,
    setIsBusy,
    setCapturePhase,
    setIsRecording,
    onCameraReadyChange,
    waitForCamera,
    getMicPermission,
    requestMicPermission,
    showToast,
  ]);
}
