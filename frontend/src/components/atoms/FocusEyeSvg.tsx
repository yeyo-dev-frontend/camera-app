import React from "react";
import Svg, { Circle, Path } from "react-native-svg";

import { BLOOD_COLORS as blood } from "../../constants/bloodDecoration";

export interface FocusEyeSvgProps {
  readonly focused?: boolean;
}

function FocusEyeSvgImpl({ focused = false }: FocusEyeSvgProps) {
  const ink = focused ? "#edb0bb" : "#e7d6d2";
  return (
    <Svg width={88} height={48} viewBox="0 0 88 48" fill="none">
      <Path
        d="M5 27 Q24 6 44 10 Q66 9 83 27 Q65 44 44 43 Q23 43 5 27Z"
        fill="#15070ccc"
        stroke={blood.shadow}
        strokeWidth="4"
      />
      <Path
        d="M5 27 Q24 6 44 10 Q66 9 83 27 M5 27 Q25 44 44 43 Q65 44 83 27"
        stroke={ink}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <Path
        d="M13 19 Q8 15 7 11 M23 13 Q18 8 18 4 M35 10 Q32 5 33 1 M48 10 Q49 5 51 2 M60 13 Q65 7 65 3 M71 18 Q78 13 80 8 M79 24 L87 20"
        stroke={ink}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Circle
        cx="44"
        cy="27"
        r="12"
        fill={blood.wine}
        stroke={blood.highlight}
        strokeWidth="1.4"
      />
      <Circle cx="44" cy="27" r="7" fill="#10050a" />
      <Circle cx="40" cy="23" r="2.4" fill="#f6e3df" />
      <Circle cx="48" cy="31" r="1" fill={ink} />
      <Path
        d="M21 38 L18 43 M30 41 L29 46 M59 41 L61 46 M70 37 L74 42"
        stroke={ink}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export const FocusEyeSvg = React.memo(FocusEyeSvgImpl);
