import React, { useMemo } from "react";
import { Animated } from "react-native";

import { GLOW_SHADOWS } from "../../../constants/shadows";
import { CornerMarks, Paragraph } from "../../atoms";

export interface DarkToastBannerProps {
  readonly toastMessage: string | null;
  readonly toastAnim: Animated.Value;
  readonly elevated?: boolean;
}

function DarkToastBannerImpl({
  toastMessage,
  toastAnim,
  elevated = false,
}: DarkToastBannerProps) {
  const translateY = useMemo(
    () =>
      toastAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [10, 0],
      }),
    [toastAnim],
  );

  if (!toastMessage) return null;

  return (
    <Animated.View
      pointerEvents="none"
      className={`absolute ${
        elevated ? "bottom-[118px]" : "bottom-[22px]"
      } self-center bg-[#0a0405]/85 px-4 py-2`}
      style={[
        GLOW_SHADOWS.toast,
        { opacity: toastAnim, transform: [{ translateY }] },
      ]}
    >
      <Paragraph className="text-[#ffe4e4] text-[11px] font-bold tracking-[1.4px]">
        {toastMessage}
      </Paragraph>
      <CornerMarks active fourCorners size={7} />
    </Animated.View>
  );
}

export const DarkToastBanner = React.memo(DarkToastBannerImpl);
