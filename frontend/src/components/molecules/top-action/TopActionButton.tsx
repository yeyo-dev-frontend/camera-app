import React, { type ReactNode } from "react";

import { GLOW_SHADOWS } from "../../../constants/shadows";
import { BloodDripsSvg, Box, CornerMarks, RedAuraSvg } from "../../atoms";
import { BloodButton } from "../blood-button/BloodButton";

export interface TopActionButtonProps {
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly accessibilityLabel: string;
  readonly auraIntensity?: number;
  readonly dripHeight?: number;
  readonly children: ReactNode;
}

function TopActionButtonImpl({
  onPress,
  disabled = false,
  accessibilityLabel,
  auraIntensity = 0.55,
  dripHeight = 22,
  children,
}: TopActionButtonProps) {
  return (
    <Box className="w-[52px] h-[52px] items-center justify-center">
      <Box
        className="absolute items-center justify-center"
        pointerEvents="none"
      >
        <RedAuraSvg size={78} intensity={auraIntensity} />
      </Box>
      <BloodButton
        bloodVisible={false}
        onPress={onPress}
        disabled={disabled}
        accessibilityLabel={accessibilityLabel}
        style={GLOW_SHADOWS.control}
        className={`w-12 h-12 bg-[#080102]/80 items-center justify-center ${
          disabled ? "opacity-45" : "opacity-100"
        }`}
      >
        <CornerMarks idleColor="#dd2222" size={10} thickness={2} />
        {children}
      </BloodButton>
      <Box className="absolute top-[46px] items-center" pointerEvents="none">
        <BloodDripsSvg width={44} height={dripHeight} />
      </Box>
    </Box>
  );
}

export const TopActionButton = React.memo(TopActionButtonImpl);
