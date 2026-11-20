import React, { type ReactNode } from "react";
import {
  Text,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from "react-native";

export interface TitleProps extends TextProps {
  readonly className?: string;
  readonly style?: StyleProp<TextStyle>;
  readonly children?: ReactNode;
}

function TitleImpl({
  className = "text-bone-100 text-sm font-extrabold tracking-[2px]",
  style = undefined,
  children = undefined,
  ...props
}: TitleProps) {
  return (
    <Text className={className} style={style} {...props}>
      {children}
    </Text>
  );
}

export const Title = React.memo(TitleImpl);
