import React, { type ComponentRef, type RefObject } from "react";
import { StyleSheet } from "react-native";
import { Camera } from "react-native-vision-camera";

import { useNativeVideoSession } from "../../../hooks/camera-video/useNativeVideoSession";
import {
  VIDEO_FRAME_RATE,
  type VideoQuality,
} from "../../../services/video/videoCapturePolicy";
import type {
  CameraControllerHandle,
  CameraFacing,
} from "../../../types/camera";

export interface NativeVideoCameraProps {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly facing: CameraFacing;
  readonly muted: boolean;
  readonly quality?: VideoQuality;
  readonly mirrorFront: boolean;
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly onReady: () => void;
  readonly onError: (error: { message?: string }) => void;
  readonly onReadyChange: (ready: boolean) => void;
}

export function NativeVideoCamera({
  cameraRef,
  facing,
  muted,
  quality = "1080p",
  mirrorFront,
  enableTorch,
  zoom,
  exposureBias,
  onReady,
  onError,
  onReadyChange,
}: NativeVideoCameraProps) {
  const { viewRef, outputs, handleStarted, handleStopped, handleError } =
    useNativeVideoSession({
      cameraRef,
      facing,
      muted,
      quality,
      enableTorch,
      zoom,
      exposureBias,
      onReady,
      onError,
      onReadyChange,
    });

  return (
    <Camera
      ref={viewRef as unknown as React.Ref<ComponentRef<typeof Camera>>}
      style={StyleSheet.absoluteFill}
      device={facing}
      isActive
      outputs={outputs}
      constraints={VIDEO_CONSTRAINTS}
      orientationSource="interface"
      resizeMode="cover"
      mirrorMode={facing === "front" && mirrorFront ? "on" : "off"}
      onStarted={handleStarted}
      onStopped={handleStopped}
      onError={handleError}
    />
  );
}

const VIDEO_CONSTRAINTS = [{ fps: VIDEO_FRAME_RATE }];
