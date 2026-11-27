import React from "react";
import Svg, { Circle, Path } from "react-native-svg";

export interface IconFaceScanProps {
  readonly size?: number;
  readonly color?: string;
}

function IconFaceScanImpl({ size = 13, color = "#e4e4e7" }: IconFaceScanProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="square"
      />
      <Path
        d="M6.5 12c1.6-2.5 3.6-3.7 5.5-3.7s3.9 1.2 5.5 3.7c-1.6 2.5-3.6 3.7-5.5 3.7s-3.9-1.2-5.5-3.7Z"
        stroke={color}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="12" r="2" fill={color} />
    </Svg>
  );
}

export const IconFaceScan = React.memo(IconFaceScanImpl);
