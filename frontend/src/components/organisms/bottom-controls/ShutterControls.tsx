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
    <Box className="w-full h-[112px] mt-2 items-center justify-center">
      {[CAMERA_MODES.PICTURE, CAMERA_MODES.VIDEO].map((buttonMode) => {
        const isVideo = buttonMode === CAMERA_MODES.VIDEO;
        return (
          <ShutterLensButton
            key={buttonMode}
            isVideo={isVideo}
            primary={isVideo === videoIsPrimary}
            disabled={disabled || (!isVideo && isRecording)}
            isBusy={isBusy}
            isRecording={isRecording}
            recordPulseAnim={recordPulseAnim}
            onPress={isVideo ? onToggleVideo : onTakePicture}
          />
        );
      })}
      {isBusy && (
        <Paragraph className="absolute bottom-0 text-[#ecd8d3] text-[9px] tracking-[2px]">
          PROCESANDO
        </Paragraph>
      )}
    </Box>
  );
}

export const ShutterControls = React.memo(ShutterControlsImpl);
