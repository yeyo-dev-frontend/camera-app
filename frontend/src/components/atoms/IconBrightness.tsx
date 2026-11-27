import React from "react";
import Svg, { Circle, Path } from "react-native-svg";

export interface IconBrightnessProps {
  readonly size?: number;
  readonly color?: string;
}

function IconBrightnessImpl({
  size = 13,
  color = "#e4e4e7",
}: IconBrightnessProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="4" stroke={color} strokeWidth="2" />
      <Path
        d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export const IconBrightness = React.memo(IconBrightnessImpl);
