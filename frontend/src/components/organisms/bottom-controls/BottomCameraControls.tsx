import React from "react";
import { Platform, type Animated } from "react-native";

import type { CameraMode, CapturedPhotoInfo } from "../../../types/camera";
import { Box, IconFlipArrows } from "../../atoms";
import { TopActionButton } from "../../molecules/top-action/TopActionButton";
import { LastPhotoThumb } from "../../molecules/viewfinder-status/LastPhotoThumb";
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
  readonly lastPhoto: CapturedPhotoInfo | null;
  readonly onOpenPhotoPreview: () => void;
  readonly onFlipCamera: () => void;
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
  lastPhoto,
  onOpenPhotoPreview,
  onFlipCamera,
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
      {/* Thumb | shutter | flip: the layout most camera apps use, so the
          thumb finds each control where it expects it. */}
      <Box className="w-full flex-row items-center px-[22px]">
        <Box className="w-[52px] items-center">
          <LastPhotoThumb
            lastPhoto={lastPhoto}
            isRecording={isRecording}
            onOpenPhotoPreview={onOpenPhotoPreview}
          />
        </Box>
        <ShutterControls
          mode={mode}
          isBusy={isBusy}
          disabled={isBusy || !cameraReady}
          onTakePicture={onTakePicture}
          onToggleVideo={onToggleVideo}
          isRecording={isRecording}
          recordPulseAnim={recordPulseAnim}
        />
        <TopActionButton
          accessibilityLabel="Girar cámara"
          onPress={onFlipCamera}
          disabled={isRecording || isBusy}
          auraIntensity={0.58}
          dripHeight={20}
        >
          <IconFlipArrows size={22} color="#ececf0" />
        </TopActionButton>
      </Box>
    </Box>
  );
}

export const BottomCameraControls = React.memo(BottomCameraControlsImpl);
