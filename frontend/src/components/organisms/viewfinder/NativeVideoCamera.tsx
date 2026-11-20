import React, {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type RefObject,
} from "react";
import { StyleSheet } from "react-native";
import {
  Camera,
  useCameraDevice,
  useVideoOutput,
  type CameraController,
  type CameraOutput,
  type FocusOptions,
} from "react-native-vision-camera";

import {
  createVideoRecorderBridge,
  type NativeRecorderLike,
} from "../../../services/video/createVideoRecorderBridge";
import type {
  CameraControllerHandle,
  CameraFacing,
  FocusViewPoint,
} from "../../../types/camera";
import {
  resolveNativeExposureBias,
  resolveNativeZoom,
} from "../../../utils/cameraHardwareControls";

export interface NativeVideoCameraProps {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly facing: CameraFacing;
  readonly muted: boolean;
  readonly mirrorFront: boolean;
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly onReady: () => void;
  readonly onError: (error: { message?: string }) => void;
  readonly onReadyChange: (ready: boolean) => void;
}

interface VisionCameraRefHandle {
  readonly controller?: CameraController;
  focusTo: (point: FocusViewPoint, options?: FocusOptions) => Promise<void>;
}

export function NativeVideoCamera({
  cameraRef,
  facing,
  muted,
  mirrorFront,
  enableTorch,
  zoom,
  exposureBias,
  onReady,
  onError,
  onReadyChange,
}: NativeVideoCameraProps) {
  const viewRef = useRef<VisionCameraRefHandle | null>(null);
  const ready = useRef(false);
  const [started, setStarted] = useState(false);
  const device = useCameraDevice(facing);
  const output = useVideoOutput({
    enableAudio: !muted,
    fileType: "mp4",
    targetResolution: { width: 1920, height: 1080 },
  });
  const outputs = useMemo<CameraOutput[]>(() => [output], [output]);
  const recorder = useMemo(
    () =>
      createVideoRecorderBridge(
        () =>
          output.createRecorder({}) as unknown as Promise<NativeRecorderLike>,
      ),
    [output],
  );
  useEffect(
    () => () => {
      void recorder.stopRecording();
    },
    [recorder],
  );

  useEffect(() => {
    if (!started || !device?.hasTorch || !viewRef.current?.controller) return;
    viewRef.current.controller
      .setTorchMode(enableTorch ? "on" : "off")
      .catch((error) => console.warn("Linterna de vídeo:", error));
  }, [started, device?.hasTorch, enableTorch]);

  useEffect(() => {
    const ctrl = viewRef.current?.controller;
    if (!started || !ctrl) return;
    const targetZoom = resolveNativeZoom(zoom, {
      minZoom: ctrl.minZoom,
      maxZoom: ctrl.maxZoom,
    });
    ctrl.setZoom(targetZoom).catch(() => {});
  }, [started, zoom]);

  useEffect(() => {
    const ctrl = viewRef.current?.controller;
    if (!started || !ctrl) return;
    const targetEv = resolveNativeExposureBias(exposureBias, {
      supportsExposureBias: device?.supportsExposureBias,
      minExposureBias: device?.minExposureBias,
      maxExposureBias: device?.maxExposureBias,
    });
    if (targetEv !== null) {
      ctrl.setExposureBias(targetEv).catch(() => {});
    }
  }, [
    started,
    exposureBias,
    device?.supportsExposureBias,
    device?.minExposureBias,
    device?.maxExposureBias,
  ]);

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

  return (
    <Camera
      ref={viewRef as unknown as React.Ref<ComponentRef<typeof Camera>>}
      style={StyleSheet.absoluteFill}
      device={facing}
      isActive
      outputs={outputs}
      orientationSource="interface"
      resizeMode="cover"
      mirrorMode={facing === "front" && mirrorFront ? "on" : "off"}
      onStarted={() => {
        ready.current = true;
        setStarted(true);
        onReady();
      }}
      onStopped={() => {
        ready.current = false;
        setStarted(false);
        onReadyChange(false);
      }}
      onError={(error) => {
        ready.current = false;
        onError(error);
      }}
    />
  );
}
