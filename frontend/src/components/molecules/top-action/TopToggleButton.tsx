import { Ionicons } from "@expo/vector-icons";
import React from "react";

import { GLOW_SHADOWS, MONO_FONT_STYLE } from "../../../constants/shadows";
import { CornerMarks, Paragraph } from "../../atoms";
import { BloodButton } from "../blood-button/BloodButton";

export interface TopToggleButtonProps {
  readonly icon: React.ComponentProps<typeof Ionicons>["name"];
  readonly caption: string;
  readonly active: boolean;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly accessibilityLabel: string;
}

// Compact one-tap control for settings used on every shot (flash, timer).
// The caption shows the current state so the user never has to guess.
function TopToggleButtonImpl({
  icon,
  caption,
  active,
  onPress,
  disabled = false,
  accessibilityLabel,
}: TopToggleButtonProps) {
  return (
    <BloodButton
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      style={GLOW_SHADOWS.control}
      className={`min-w-[56px] h-12 px-1.5 items-center justify-center ${
        active ? "bg-[#5a080e]/60" : "bg-[#080102]/80"
      } ${disabled ? "opacity-45" : "opacity-100"}`}
    >
      <CornerMarks
        active={active}
        idleColor="#dd2222"
        size={10}
        thickness={2}
      />
      <Ionicons name={icon} size={18} color={active ? "#ff5c6c" : "#d8d8dc"} />
      <Paragraph
        style={MONO_FONT_STYLE}
        numberOfLines={1}
        className={`text-[8px] font-bold tracking-[0.6px] mt-[2px] ${
          active ? "text-[#fff3ec]" : "text-[#a8a8b0]"
        }`}
      >
        {caption}
      </Paragraph>
    </BloodButton>
  );
}

export const TopToggleButton = React.memo(TopToggleButtonImpl);
