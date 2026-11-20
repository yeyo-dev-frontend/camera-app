import React, { useState, type ReactNode } from "react";
import type { GestureResponderEvent } from "react-native";

import type { BloodAccentVariant } from "../../../types/filters";
import { BloodAccentSvg, Box, Btn, type BtnProps } from "../../atoms";

const placements: Record<BloodAccentVariant, string> = {
  ring: "absolute inset-0",
  corner: "absolute top-0 right-0 w-[23px] h-[23px]",
  underline: "absolute bottom-0 left-[3px] right-[3px] h-[9px]",
};

export interface BloodButtonProps extends BtnProps {
  readonly bloodVariant?: BloodAccentVariant;
  readonly bloodVisible?: boolean;
  readonly disabled?: boolean;
  readonly children?: ReactNode;
  readonly onPressIn?: (event: GestureResponderEvent) => void;
  readonly onPressOut?: (event: GestureResponderEvent) => void;
}

// Decoration stays inside the touch target and inherits its disabled opacity.
// Press feedback is event-driven: no timers or continuous animation per button.
function BloodButtonImpl({
  bloodVariant = "corner",
  bloodVisible = true,
  disabled = false,
  children = undefined,
  onPressIn = undefined,
  onPressOut = undefined,
  ...props
}: BloodButtonProps) {
  const [pressed, setPressed] = useState(false);
  return (
    <Btn
      {...props}
      disabled={disabled}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
    >
      {children}
      {bloodVisible && (
        <Box
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className={placements[bloodVariant] || placements.corner}
        >
          <BloodAccentSvg
            variant={bloodVariant}
            pressed={pressed && !disabled}
          />
        </Box>
      )}
    </Btn>
  );
}

export const BloodButton = React.memo(BloodButtonImpl);
