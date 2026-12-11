import React from "react";
import type { Animated } from "react-native";

import { CAMERA_MODES } from "../../../constants/theme";
import type { CameraMode } from "../../../types/camera";
import { Box, Paragraph } from "../../atoms";
import { ShutterLensButton } from "../../molecules/shutter-button/ShutterLensButton";

export interface ShutterControlsProps {
  readonly mode: CameraMode;
  readonly onTakePicture: () => void;
  readonly onToggleVideo: () => void;
  readonly isRecording: boolean;
  readonly isBusy: boolean;
  readonly disabled?: boolean;
  readonly recordPulseAnim: Animated.Value;
}

function ShutterControlsImpl({
  mode,
  onTakePicture,
  onToggleVideo,
  isRecording,
  isBusy,
  disabled = isBusy,
  recordPulseAnim,
}: ShutterControlsProps) {
  const videoIsPrimary = mode === CAMERA_MODES.VIDEO || isRecording;

  return (
    <Box className="flex-1 h-[112px] mt-2 items-center justify-center">
      {/* Only the active mode's shutter: the FOTO / VIDEO tabs above already
          switch modes, and a second lens button collided with flip camera. */}
      <ShutterLensButton
        isVideo={videoIsPrimary}
        primary
        disabled={disabled}
        isBusy={isBusy}
        isRecording={isRecording}
        recordPulseAnim={recordPulseAnim}
        onPress={videoIsPrimary ? onToggleVideo : onTakePicture}
      />
      {isBusy && (
        <Paragraph className="absolute bottom-0 text-[#ecd8d3] text-[9px] tracking-[2px]">
          PROCESANDO
        </Paragraph>
      )}
    </Box>
  );
}

export const ShutterControls = React.memo(ShutterControlsImpl);
