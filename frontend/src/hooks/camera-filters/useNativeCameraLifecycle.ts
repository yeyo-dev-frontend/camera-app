import { useCallback, useMemo, useRef, useState, type RefObject } from "react";
import {
  useCameraDevice,
  usePhotoOutput,
  type CameraOutput,
} from "react-native-vision-camera";

import type {
  CameraControllerHandle,
  CameraFacing,
  FlashMode,
} from "../../types/camera";
import type { NativeSessionHandle } from "./useAndroidCameraSession";
import { useNativeCameraControl } from "./useNativeCameraControl";

export interface UseNativeCameraLifecycleProps {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly facing: CameraFacing;
  readonly flash: FlashMode;
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly mirrorFront: boolean;
  readonly isActive: boolean;
  readonly onReadyChange: (ready: boolean) => void;
}

export interface UseNativeCameraLifecycleResult {
  readonly session: RefObject<NativeSessionHandle | null>;
  readonly attempt: number;
  readonly error: string;
  readonly outputs: CameraOutput[];
  readonly reportError: (cause: unknown) => void;
  readonly handleStarted: () => void;
  readonly handleStopped: () => void;
  readonly handleRetry: () => void;
}

export function useNativeCameraLifecycle(
  props: UseNativeCameraLifecycleProps,
): UseNativeCameraLifecycleResult {
  const { facing, onReadyChange } = props;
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
  const outputs = useMemo<CameraOutput[]>(() => [photoOutput], [photoOutput]);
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
    reportError,
    handleStarted,
    handleStopped,
    handleRetry,
  };
}
