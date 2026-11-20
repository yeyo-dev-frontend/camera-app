import { CameraView } from "expo-camera";
import React, {
  useCallback,
  useState,
  type ComponentType,
  type RefObject,
} from "react";
import { StyleSheet } from "react-native";

import { useVideoCameraSession } from "../../../hooks/camera-video/useVideoCameraSession";
import { useVideoFocusBridge } from "../../../hooks/camera-video/useVideoFocusBridge";
import type {
  CameraControllerHandle,
  CameraFacing,
  FlashMode,
} from "../../../types/camera";
import { resolveExpoNormalizedZoom } from "../../../utils/cameraHardwareControls";
import { CameraStatusMessage } from "../../molecules/viewfinder-status/CameraStatusMessage";
import { supportsLiveFilters } from "./FilterCamera";
import type { NativeVideoCameraProps } from "./NativeVideoCamera";

const NativeVideo: ComponentType<NativeVideoCameraProps> | null =
  supportsLiveFilters
    ? (
        require("./NativeVideoCamera") as {
          NativeVideoCamera: ComponentType<NativeVideoCameraProps>;
        }
      ).NativeVideoCamera
    : null;

export interface VideoCameraProps {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly facing: CameraFacing;
  readonly flash: FlashMode;
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly mirrorFront: boolean;
  readonly muted: boolean;
  readonly onReadyChange: (ready: boolean) => void;
}

interface VideoCameraSessionProps extends VideoCameraProps {
  readonly onRetry: () => void;
}

function VideoCameraSession({
  cameraRef,
  facing,
  flash,
  enableTorch,
  zoom,
  exposureBias,
  mirrorFront,
  muted,
  onReadyChange,
  onRetry,
}: VideoCameraSessionProps) {
  const { viewRef, autofocus } = useVideoFocusBridge(
    NativeVideo ? null : cameraRef,
  );
  const { mounted, error, handleReady, handleError } =
    useVideoCameraSession(onReadyChange);

  if (error) return <CameraStatusMessage message={error} onRetry={onRetry} />;
  if (!mounted)
    return <CameraStatusMessage message="Abriendo cámara de vídeo…" />;

  if (NativeVideo)
    return (
      <NativeVideo
        cameraRef={cameraRef}
        facing={facing}
        muted={muted}
        mirrorFront={mirrorFront}
        enableTorch={enableTorch}
        zoom={zoom}
        exposureBias={exposureBias}
        onReady={handleReady}
        onError={handleError}
        onReadyChange={onReadyChange}
      />
    );

  return (
    <CameraView
      ref={viewRef}
      style={StyleSheet.absoluteFill}
      facing={facing}
      mode="video"
      flash={flash}
      mute={muted}
      autofocus={autofocus}
      enableTorch={enableTorch}
      zoom={resolveExpoNormalizedZoom(zoom)}
      mirror={facing === "front" && mirrorFront}
      onCameraReady={handleReady}
      onMountError={handleError}
    />
  );
}

export function VideoCamera(props: VideoCameraProps) {
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return <VideoCameraSession key={attempt} {...props} onRetry={retry} />;
}
