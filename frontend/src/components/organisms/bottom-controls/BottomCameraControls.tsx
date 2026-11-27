import React from "react";
import { Platform, type Animated } from "react-native";

import type { CameraMode } from "../../../types/camera";
import { Box } from "../../atoms";
import { ModeSelector } from "./ModeSelector";
import { ShutterControls } from "./ShutterControls";

export interface BottomCameraControlsProps {
  readonly mode: CameraMode;
  readonly onSelectMode: (mode: CameraMode) => void;
  readonly isBusy: boolean;
  readonly cameraReady: boolean;
  readonly isRecording: boolean;
  readonly onTakePicture: () => void;
  readonly onToggleVideo: () => void;
  readonly recordPulseAnim: Animated.Value;
}

function BottomCameraControlsImpl({
  mode,
  onSelectMode,
  isBusy,
  cameraReady,
  isRecording,
  onTakePicture,
  onToggleVideo,
  recordPulseAnim,
}: BottomCameraControlsProps) {
  return (
    <Box
      className={`z-10 items-center pt-[10px] ${Platform.OS === "android" ? "pb-[14px]" : "pb-[6px]"}`}
    >
      <ModeSelector
        mode={mode}
        onSelectMode={onSelectMode}
        isBusy={isBusy}
        isRecording={isRecording}
      />
      <ShutterControls
        mode={mode}
        isBusy={isBusy}
        disabled={isBusy || !cameraReady}
        onTakePicture={onTakePicture}
        onToggleVideo={onToggleVideo}
        isRecording={isRecording}
        recordPulseAnim={recordPulseAnim}
      />
    </Box>
  );
}

export const BottomCameraControls = React.memo(BottomCameraControlsImpl);
