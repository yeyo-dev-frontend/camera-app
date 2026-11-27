import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  useCameraDevice,
  usePhotoOutput,
  type CameraOutput,
} from "react-native-vision-camera";
import {
  createSynchronizable,
  type Synchronizable,
} from "react-native-worklets";

import type { DetectedFaceLandmarks } from "../../services/face-detection/faceDetectorWorklet";
import { createLiveMlKitFaceOutput } from "../../services/face-detection/mlKitFaceDetector";
import type {
  CameraControllerHandle,
  CameraFacing,
  FaceEffectMode,
  FlashMode,
} from "../../types/camera";
import type { NativeSessionHandle } from "./useAndroidCameraSession";
import { useNativeCameraControl } from "./useNativeCameraControl";

export interface MlKitLiveFaceSnapshot {
  readonly face: DetectedFaceLandmarks | null;
  readonly updatedAt: number;
}

export interface UseNativeCameraLifecycleProps {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly facing: CameraFacing;
  readonly flash: FlashMode;
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly faceEffect: FaceEffectMode;
  readonly mirrorFront: boolean;
  readonly isActive: boolean;
  readonly onReadyChange: (ready: boolean) => void;
}

export interface UseNativeCameraLifecycleResult {
  readonly session: RefObject<NativeSessionHandle | null>;
  readonly attempt: number;
  readonly error: string;
  readonly outputs: CameraOutput[];
  readonly mlKitFaceSync: Synchronizable<MlKitLiveFaceSnapshot>;
  readonly reportError: (cause: unknown) => void;
  readonly handleStarted: () => void;
  readonly handleStopped: () => void;
  readonly handleRetry: () => void;
}

export function useNativeCameraLifecycle(
  props: UseNativeCameraLifecycleProps,
): UseNativeCameraLifecycleResult {
  const { facing, faceEffect, mirrorFront, onReadyChange } = props;
  const device = useCameraDevice(facing);
  const ready = useRef(false);
  const session = useRef<NativeSessionHandle | null>(null);
  const [started, setStarted] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const photoOutput = usePhotoOutput({
    containerFormat: "jpeg",
    quality: 0.92,
  });

  const mlKitFaceSync = useMemo(
    () =>
      createSynchronizable<MlKitLiveFaceSnapshot>({
        face: null,
        updatedAt: 0,
      }),
    [],
  );

  const faceDetectionEnabled = faceEffect !== "off";
  const faceOutput = useMemo<CameraOutput | null>(() => {
    if (!faceDetectionEnabled) return null;
    return createLiveMlKitFaceOutput({
      facing,
      mirrorFront,
      onFaceDetected(face, timestamp) {
        mlKitFaceSync.setBlocking({
          face,
          updatedAt: timestamp,
        });
      },
      onError(err) {
        console.warn("ML Kit face detector:", err);
      },
    });
  }, [faceDetectionEnabled, facing, mirrorFront, mlKitFaceSync]);

  useEffect(() => {
    if (!faceOutput) {
      mlKitFaceSync.setBlocking({ face: null, updatedAt: 0 });
      return;
    }
    return () => {
      mlKitFaceSync.setBlocking({ face: null, updatedAt: 0 });
      try {
        (faceOutput as { dispose?: () => void }).dispose?.();
      } catch {}
    };
  }, [faceOutput, mlKitFaceSync]);

  const outputs = useMemo<CameraOutput[]>(
    () => (faceOutput ? [photoOutput, faceOutput] : [photoOutput]),
    [photoOutput, faceOutput],
  );
  const hasFlash = device?.hasFlash ?? false;
  const hasTorch = device?.hasTorch ?? false;

  useNativeCameraControl({
    ...props,
    session,
    ready,
    started,
    error,
    hasFlash,
    hasTorch,
    photoOutput,
  });

  const reportError = useCallback(
    (cause: unknown) => {
      ready.current = false;
      onReadyChange(false);
      setError("No se pudo abrir la cámara.");
      console.error("Filtered camera:", cause);
    },
    [onReadyChange],
  );
  const handleStarted = useCallback(() => {
    ready.current = true;
    setStarted(true);
    onReadyChange(true);
  }, [onReadyChange]);
  const handleStopped = useCallback(() => {
    ready.current = false;
    setStarted(false);
    onReadyChange(false);
  }, [onReadyChange]);
  const handleRetry = useCallback(() => {
    setStarted(false);
    setError("");
    setAttempt((v) => v + 1);
  }, []);

  return {
    session,
    attempt,
    error,
    outputs,
    mlKitFaceSync,
    reportError,
    handleStarted,
    handleStopped,
    handleRetry,
  };
}
