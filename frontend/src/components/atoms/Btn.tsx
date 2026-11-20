import React, { type ReactNode } from "react";
import {
  TouchableOpacity,
  type AccessibilityRole,
  type AccessibilityState,
  type GestureResponderEvent,
  type StyleProp,
  type TouchableOpacityProps,
  type ViewStyle,
} from "react-native";

export interface BtnProps extends TouchableOpacityProps {
  readonly className?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly onPress?: (event: GestureResponderEvent) => void;
  readonly disabled?: boolean;
  readonly activeOpacity?: number;
  readonly accessibilityRole?: AccessibilityRole;
  readonly accessibilityLabel?: string;
  readonly accessibilityState?: AccessibilityState;
  readonly children?: ReactNode;
}

function BtnImpl({
  className = "",
  style = undefined,
  onPress = undefined,
  disabled = false,
  activeOpacity = 0.75,
  accessibilityRole = "button",
  accessibilityLabel = undefined,
  accessibilityState = undefined,
  children = undefined,
  ...props
}: BtnProps) {
  return (
    <TouchableOpacity
      className={className}
      style={style}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={activeOpacity}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState ?? { disabled }}
      {...props}
    >
      {children}
    </TouchableOpacity>
  );
}

export const Btn = React.memo(BtnImpl);
