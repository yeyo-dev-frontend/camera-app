import React from "react";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import { CornerMarks, Paragraph, PressArea } from "../../atoms";

export interface VideoHudButtonProps {
  readonly label: string;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly accessibilityLabel?: string;
  readonly onPress: () => void;
}

function VideoHudButtonImpl({
  label,
  selected = false,
  disabled = false,
  accessibilityLabel = undefined,
  onPress,
}: VideoHudButtonProps) {
  return (
    <PressArea
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-[44px] justify-center items-center px-2 shrink ${
        selected ? "bg-[#28442bcc]" : "bg-[#080c08aa]"
      } ${disabled ? "opacity-55" : "opacity-100"}`}
    >
      <CornerMarks
        active={selected}
        idleColor="#73816a"
        activeColor="#c0efae"
        bleed={false}
      />
      <Paragraph
        style={MONO_FONT_STYLE}
        className="text-[#dce6cc] text-[9px] leading-[15px]"
      >
        {label}
      </Paragraph>
    </PressArea>
  );
}

export const VideoHudButton = React.memo(VideoHudButtonImpl);
