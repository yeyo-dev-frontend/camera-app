import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  CommonResolutions,
  useCameraDevice,
  usePhotoOutput,
  type CameraOutput,
} from "react-native-vision-camera";
import type { Synchronizable } from "react-native-worklets";

import { PHOTO_QUALITY_CONFIG } from "../../constants/theme";
import { warmUpPhotoPipeline } from "../../services/skia-photo/skiaFilterService";
import type {
  CameraControllerHandle,
  CameraFacing,
  FaceEffectMode,
  FlashMode,
  PhotoQuality,
} from "../../types/camera";
import type { NativeSessionHandle } from "./useAndroidCameraSession";
import {
  useLiveMlKitFaceOutput,
  type MlKitLiveFaceSnapshot,
} from "./useLiveMlKitFaceOutput";
import { useNativeCameraControl } from "./useNativeCameraControl";

export type { MlKitLiveFaceSnapshot } from "./useLiveMlKitFaceOutput";

export interface UseNativeCameraLifecycleProps {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly facing: CameraFacing;
  readonly flash: FlashMode;
  readonly photoQuality: PhotoQuality;
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly faceEffect: FaceEffectMode;
  readonly mirrorFront: boolean;
  readonly isActive: boolean;
  readonly isBusy?: boolean;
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
  const {
    facing,
    faceEffect,
    mirrorFront,
    isActive,
    isBusy = false,
    onReadyChange,
  } = props;
  const device = useCameraDevice(facing);
  const ready = useRef(false);
  const session = useRef<NativeSessionHandle | null>(null);
  const [started, setStarted] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const quality = PHOTO_QUALITY_CONFIG[props.photoQuality];
  const photoOutput = usePhotoOutput({
    containerFormat: "jpeg",
    quality: quality.sensorQuality,
    targetResolution:
      props.photoQuality === "max"
        ? CommonResolutions.UHD_4_3
        : {
            width: (quality.maxDimension * 3) / 4,
            height: quality.maxDimension,
          },
    qualityPrioritization:
      props.photoQuality === "standard" &&
      device?.supportsSpeedQualityPrioritization
        ? "speed"
        : "balanced",
  });

  const { faceOutput, mlKitFaceSync } = useLiveMlKitFaceOutput({
    facing,
    faceEffect,
    mirrorFront,
    isActive,
    isBusy,
  });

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
    mlKitFaceSync,
  });

  useEffect(
    () => () => {
      ready.current = false;
      onReadyChange(false);
    },
    [onReadyChange],
  );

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
  useEffect(() => {
    if (!started) return;
    const timer = setTimeout(() => {
      warmUpPhotoPipeline(faceEffect).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [started, faceEffect]);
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
