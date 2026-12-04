import React, { type ComponentType, type RefObject } from "react";
import { Platform, StyleSheet } from "react-native";
import { SkiaCamera } from "react-native-vision-camera-skia";

import { useNativeCameraLifecycle } from "../../../hooks/camera-filters/useNativeCameraLifecycle";
import { useNativeFilterWorklet } from "../../../hooks/camera-filters/useNativeFilterWorklet";
import type {
  CameraControllerHandle,
  CameraFacing,
  FaceEffectMode,
  FlashMode,
  PhotoQuality,
} from "../../../types/camera";
import type { ResolvedFilter } from "../../../types/filters";
import { CameraStatusMessage } from "../../molecules/viewfinder-status/CameraStatusMessage";
import {
  AndroidFrameCamera,
  type AndroidFrameCameraProps,
} from "./AndroidFrameCamera";

const FrameCamera: ComponentType<AndroidFrameCameraProps> =
  Platform.OS === "android"
    ? AndroidFrameCamera
    : (SkiaCamera as unknown as ComponentType<AndroidFrameCameraProps>);
const TARGET_RESOLUTION = { width: 960, height: 720 };
// Leave photo-preview FPS to the device's auto exposure. Vision Camera's Android
// resolver prefers a fixed 30–30 range when explicitly requesting 30 FPS, which
// can prevent longer exposure in dim rooms. Video retains its 30 FPS target.

export interface NativeFilterCameraProps {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly facing: CameraFacing;
  readonly flash: FlashMode;
  readonly photoQuality: PhotoQuality;
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly faceEffect?: FaceEffectMode;
  readonly mirrorFront: boolean;
  readonly activeFilter: ResolvedFilter;
  readonly showParanormalOverlay: boolean;
  readonly isActive: boolean;
  readonly isBusy?: boolean;
  readonly onReadyChange: (ready: boolean) => void;
}

function NativeFilterCameraImpl({
  cameraRef,
  facing,
  flash,
  photoQuality,
  enableTorch,
  zoom,
  exposureBias,
  faceEffect = "off",
  mirrorFront,
  activeFilter,
  showParanormalOverlay,
  isActive,
  isBusy = false,
  onReadyChange,
}: NativeFilterCameraProps) {
  const {
    session,
    attempt,
    error,
    outputs,
    mlKitFaceSync,
    reportError,
    handleStarted,
    handleStopped,
    handleRetry,
  } = useNativeCameraLifecycle({
    cameraRef,
    facing,
    flash,
    photoQuality,
    enableTorch,
    zoom,
    exposureBias,
    faceEffect,
    mirrorFront,
    isActive,
    isBusy,
    onReadyChange,
  });

  const onFrame = useNativeFilterWorklet({
    activeFilter,
    facing,
    mirrorFront,
    showParanormalOverlay,
    faceEffect,
    mlKitFaceSync,
    reportError,
  });

  return (
    <>
      <FrameCamera
        ref={session}
        key={attempt}
        style={StyleSheet.absoluteFill}
        device={facing}
        isActive={isActive && !error}
        outputs={outputs}
        orientationSource="interface"
        pixelFormat="yuv"
        targetResolution={TARGET_RESOLUTION}
        enablePreviewSizedOutputBuffers
        onFrame={onFrame}
        onStarted={handleStarted}
        onStopped={handleStopped}
        onError={reportError}
      />
      {!!error && <CameraStatusMessage message={error} onRetry={handleRetry} />}
    </>
  );
}

export const NativeFilterCamera = React.memo(NativeFilterCameraImpl);
