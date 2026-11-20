import React from "react";
import Svg, { Path } from "react-native-svg";

import { BLOOD_COLORS as blood } from "../../constants/bloodDecoration";

function BloodTearsSvgImpl() {
  return (
    <Svg width={88} height={38} viewBox="0 0 88 38" fill="none">
      <Path
        d="M25 0 Q30 2 34 1 Q30 10 31 17 L32 27 Q33 36 28 37 Q23 36 25 29 L27 17 Z M55 1 Q59 2 63 0 L60 13 Q59 18 62 24 Q63 30 59 31 Q54 30 56 24 L57 14 Z M72 0 L75 0 L74 10 Q72 15 70 10Z"
        fill={blood.body}
        stroke={blood.shadow}
        strokeWidth="0.7"
      />
      <Path
        d="M29 5 L29 18 M28 28 L28 32 M59 5 L59 14 M59 25 L59 27"
        stroke={blood.highlight}
        strokeWidth="1"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export const BloodTearsSvg = React.memo(BloodTearsSvgImpl);
