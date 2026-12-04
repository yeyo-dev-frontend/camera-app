import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  useCameraDevice,
  useVideoOutput,
  type CameraController,
  type CameraOutput,
  type FocusOptions,
} from "react-native-vision-camera";

import { createVideoRecorderBridge } from "../../services/video/createVideoRecorderBridge";
import {
  getVideoCaptureProfile,
  type VideoQuality,
} from "../../services/video/videoCapturePolicy";
import type {
  CameraControllerHandle,
  CameraFacing,
  FocusViewPoint,
} from "../../types/camera";
import { useNativeHardwareSync } from "../camera-hardware/useNativeHardwareSync";

export interface VisionVideoCameraRefHandle {
  readonly controller?: CameraController;
  focusTo: (point: FocusViewPoint, options?: FocusOptions) => Promise<void>;
}

export interface UseNativeVideoSessionParams {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly facing: CameraFacing;
  readonly muted: boolean;
  readonly quality?: VideoQuality;
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly onReady: () => void;
  readonly onError: (error: { message?: string }) => void;
  readonly onReadyChange: (ready: boolean) => void;
}

export interface UseNativeVideoSessionResult {
  readonly viewRef: RefObject<VisionVideoCameraRefHandle | null>;
  readonly outputs: CameraOutput[];
  readonly handleStarted: () => void;
  readonly handleStopped: () => void;
  readonly handleError: (error: { message?: string }) => void;
}

export function useNativeVideoSession({
  cameraRef,
  facing,
  muted,
  quality = "1080p",
  enableTorch,
  zoom,
  exposureBias,
  onReady,
  onError,
  onReadyChange,
}: UseNativeVideoSessionParams): UseNativeVideoSessionResult {
  const viewRef = useRef<VisionVideoCameraRefHandle | null>(null);
  const ready = useRef(false);
  const [started, setStarted] = useState(false);
  const device = useCameraDevice(facing);
  const profile = getVideoCaptureProfile(quality);
  const output = useVideoOutput({
    enableAudio: !muted,
    fileType: "mp4",
    targetResolution: profile.targetResolution,
    targetBitRate: profile.targetBitRate,
  });
  const outputs = useMemo<CameraOutput[]>(() => [output], [output]);
  const recorder = useMemo(
    () => createVideoRecorderBridge(() => output.createRecorder({})),
    [output],
  );

  useEffect(
    () => () => {
      ready.current = false;
      void recorder.stopRecording();
    },
    [recorder],
  );

  const handleTorchError = useCallback((error: unknown) => {
    console.warn("Linterna de vídeo:", error);
  }, []);

  useNativeHardwareSync({
    holderRef: viewRef,
    started,
    hasTorch: device?.hasTorch ?? false,
    enableTorch,
    zoom,
    exposureBias,
    exposureDevice: device,
    onTorchError: handleTorchError,
  });

  useImperativeHandle(
    cameraRef,
    () => ({
      recordAsync: () => {
        if (!ready.current) throw new Error("La cámara todavía no está lista.");
        return recorder.recordAsync();
      },
      stopRecording: recorder.stopRecording,
      async focusAtPoint(point: FocusViewPoint) {
        if (!ready.current || !viewRef.current) return false;
        await viewRef.current.focusTo(point, {
          responsiveness: "snappy",
          adaptiveness: "continuous",
          autoResetAfter: 5,
        });
        return true;
      },
    }),
    [recorder],
  );

  const handleStarted = useCallback(() => {
    ready.current = true;
    setStarted(true);
    onReady();
  }, [onReady]);

  const handleStopped = useCallback(() => {
    ready.current = false;
    setStarted(false);
    onReadyChange(false);
  }, [onReadyChange]);

  const handleError = useCallback(
    (error: { message?: string }) => {
      ready.current = false;
      setStarted(false);
      onReadyChange(false);
      onError(error);
    },
    [onError, onReadyChange],
  );

  return { viewRef, outputs, handleStarted, handleStopped, handleError };
}
