import React, { type ReactNode } from "react";
import {
  Pressable,
  type AccessibilityRole,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

export interface PressAreaProps extends Omit<
  PressableProps,
  "style" | "children"
> {
  readonly className?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly onPress?: (event: GestureResponderEvent) => void;
  readonly accessibilityRole?: AccessibilityRole;
  readonly children?: ReactNode;
}

function PressAreaImpl({
  className = "",
  style = undefined,
  onPress = undefined,
  accessibilityRole = undefined,
  children = undefined,
  ...props
}: PressAreaProps) {
  return (
    <Pressable
      className={className}
      style={style}
      onPress={onPress}
      accessibilityRole={accessibilityRole}
      {...props}
    >
      {children}
    </Pressable>
  );
}

export const PressArea = React.memo(PressAreaImpl);
