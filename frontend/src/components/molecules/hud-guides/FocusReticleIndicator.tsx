import React from "react";
import { Animated } from "react-native";

import type { FocusPointState } from "../../../types/camera";
import { BloodTearsSvg, FocusEyeSvg } from "../../atoms";

export interface FocusReticleIndicatorProps {
  readonly focusPoint?: FocusPointState | null;
  readonly scaleAnim?: Animated.Value;
  readonly opacityAnim?: Animated.Value;
  readonly dripAnim?: Animated.Value;
}

function FocusReticleIndicatorImpl({
  focusPoint = null,
  scaleAnim = undefined,
  opacityAnim = undefined,
  dripAnim = undefined,
}: FocusReticleIndicatorProps) {
  if (!focusPoint) return null;
  return (
    <Animated.View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: "absolute",
        left: focusPoint.x - 44,
        top: focusPoint.y - 27,
        width: 88,
        height: 78,
        opacity: opacityAnim,
        transform: [{ scale: scaleAnim ?? 1 }],
      }}
    >
      <Animated.View
        style={{
          position: "absolute",
          top: 39,
          left: 0,
          opacity: dripAnim,
          transformOrigin: "top",
          transform: [{ scaleY: dripAnim ?? 1 }],
        }}
      >
        <BloodTearsSvg />
      </Animated.View>
      <FocusEyeSvg focused={focusPoint.focused} />
    </Animated.View>
  );
}
export const FocusReticleIndicator = React.memo(FocusReticleIndicatorImpl);
