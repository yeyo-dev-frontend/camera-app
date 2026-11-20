import React from "react";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import type { VideoEffect } from "../../../types/camera";
import { Box } from "../../atoms";
import { TapeReadout } from "../../molecules/video-controls/TapeReadout";
import { VideoHudButton } from "../../molecules/video-controls/VideoHudButton";

const EFFECT_OPTIONS: readonly [VideoEffect, string][] = [
  ["vhs", "VHS"],
  ["night", "VISIÓN NOCTURNA"],
];

export interface VideoHudProps {
  readonly isRecording: boolean;
  readonly isBusy: boolean;
  readonly muted: boolean;
  readonly onToggleMute: () => void;
  readonly effect: VideoEffect;
  readonly onSelectEffect: (effect: VideoEffect) => void;
  readonly active: boolean;
}

function VideoHudImpl({
  isRecording,
  isBusy,
  muted,
  onToggleMute,
  effect,
  onSelectEffect,
  active,
}: VideoHudProps) {
  const disabled = isRecording || isBusy;

  return (
    <Box pointerEvents="box-none" className="absolute inset-0">
      <TapeReadout
        key={isRecording ? "recording" : "standby"}
        isRecording={isRecording}
        muted={muted}
        active={active}
      />
      <Box
        style={MONO_FONT_STYLE}
        className="absolute bottom-[18px] left-[18px] right-[18px] flex-row justify-between items-center gap-[6px]"
      >
        {EFFECT_OPTIONS.map(([value, label]) => (
          <VideoHudButton
            key={value}
            label={label}
            selected={effect === value}
            disabled={disabled}
            onPress={() => onSelectEffect(value)}
          />
        ))}
        <VideoHudButton
          label={muted ? "MIC OFF" : "MIC ON"}
          accessibilityLabel={
            muted ? "Activar micrófono" : "Silenciar micrófono"
          }
          disabled={disabled}
          onPress={onToggleMute}
        />
      </Box>
    </Box>
  );
}

export const VideoHud = React.memo(VideoHudImpl);
