import React from "react";
import Svg, { Circle, Path } from "react-native-svg";

import { BLOOD_COLORS as colors } from "../../constants/bloodDecoration";
import type { BloodAccentVariant } from "../../types/filters";

export interface BloodAccentSvgProps {
  readonly variant?: BloodAccentVariant;
  readonly pressed?: boolean;
}

function BloodAccentSvgImpl({
  variant = "corner",
  pressed = false,
}: BloodAccentSvgProps) {
  const shine = pressed ? colors.pressed : colors.highlight;
  if (variant === "ring") {
    return (
      <Svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
        <Circle cx="50" cy="50" r="47" stroke={colors.shadow} strokeWidth="4" />
        <Path
          d="M9 27 A46 46 0 0 1 86 20 M95 44 A46 46 0 0 1 21 86"
          stroke="#c4121c"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <Path
          d="M24 89 Q29 88 32 93 L32 96 Q32 100 29 100 Q26 100 26 96 Z M64 92 Q69 88 72 91 L71 97 Q68 102 66 97 Z"
          fill="#990d0d"
        />
        <Path
          d="M14 25 A43 43 0 0 1 38 9 M92 58 Q88 76 76 84 M28 93 L28 96"
          stroke={shine}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.8"
        />
      </Svg>
    );
  }
  if (variant === "underline") {
    // Glowing fresh-blood line with thin drips, matching the hanging drips
    // under the settings/flip buttons instead of a flat wine blob.
    return (
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 12"
        preserveAspectRatio="none"
        fill="none"
      >
        <Path
          d="M4 2 L96 2"
          stroke="#ff1e1e"
          strokeWidth="4"
          strokeLinecap="round"
          opacity={pressed ? 0.35 : 0.22}
        />
        <Path
          d="M4 2 L96 2"
          stroke="#c4121c"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <Path
          d="M31 2 L31 8 M58 2 L58 11 M74 2 L74 6"
          stroke="#990d0d"
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.75"
        />
        <Circle cx="58" cy="11" r="1" fill="#b31212" opacity="0.8" />
      </Svg>
    );
  }
  return (
    <Svg width="100%" height="100%" viewBox="0 0 28 28" fill="none">
      <Path
        d="M9 0 L27 0"
        stroke="#c4121c"
        strokeWidth="2"
        opacity={pressed ? 1 : 0.85}
      />
      <Path
        d="M14 0 L14 13 M21 0 L21 21 M26 0 L26 8"
        stroke="#990d0d"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.7"
      />
      <Circle cx="14" cy="14" r="1.2" fill="#8f0b0b" opacity="0.65" />
      <Circle cx="21" cy="22.5" r="1.5" fill="#b31212" opacity="0.75" />
    </Svg>
  );
}

export const BloodAccentSvg = React.memo(BloodAccentSvgImpl);
