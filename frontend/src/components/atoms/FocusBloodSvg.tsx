import React from "react";
import Svg, { Path } from "react-native-svg";

import { BLOOD_COLORS as colors } from "../../constants/bloodDecoration";

function FocusBloodSvgImpl() {
  return (
    <Svg width={64} height={24} viewBox="0 0 64 24" fill="none">
      <Path
        d="M1 1 Q9 4 18 1 L19 12 Q17 19 15 12 L15 5 Q11 3 9 6 L9 18 Q6 25 4 18 L4 5 L1 4 Z M42 1 Q52 4 63 1 L63 5 L58 5 L58 13 Q55 19 53 13 L53 6 Q48 4 42 4 Z"
        fill={colors.wine}
      />
      <Path
        d="M2 2 Q9 4 15 2 M6 7 L6 17 M55 7 L55 12 M45 2 L59 3"
        stroke={colors.highlight}
        strokeWidth="0.8"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export const FocusBloodSvg = React.memo(FocusBloodSvgImpl);
