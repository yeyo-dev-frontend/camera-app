import React, { type ReactNode } from "react";
import {
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";

export interface BoxProps extends ViewProps {
  readonly className?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly children?: ReactNode;
}

function BoxImpl({
  className = "",
  style = undefined,
  children = undefined,
  ...props
}: BoxProps) {
  return (
    <View className={className} style={style} {...props}>
      {children}
    </View>
  );
}

export const Box = React.memo(BoxImpl);
