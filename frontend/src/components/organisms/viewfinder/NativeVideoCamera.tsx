import React, { type ComponentRef, type RefObject } from "react";
import { StyleSheet } from "react-native";
import { Camera } from "react-native-vision-camera";

import { useNativeVideoSession } from "../../../hooks/camera-video/useNativeVideoSession";
import type { VideoQuality } from "../../../services/video/videoCapturePolicy";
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
      orientationSource="interface"
      resizeMode="cover"
      mirrorMode={facing === "front" && mirrorFront ? "on" : "off"}
      onStarted={handleStarted}
      onStopped={handleStopped}
      onError={handleError}
    />
  );
}

// No FPS constraint on purpose: Vision Camera's Android resolver turns
// `{ fps: 30 }` into a fixed 30–30 range, which caps exposure at 1/30 s and
// made the video viewfinder (and recordings) very dark indoors. The device's
// default range lets auto exposure slow down in dim light, like photo mode.
