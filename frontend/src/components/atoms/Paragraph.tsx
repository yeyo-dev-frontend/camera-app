import React, { type ReactNode } from "react";
import {
  Text,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from "react-native";

export interface ParagraphProps extends TextProps {
  readonly className?: string;
  readonly style?: StyleProp<TextStyle>;
  readonly children?: ReactNode;
}

function ParagraphImpl({
  className = "text-bone-400 text-xs",
  style = undefined,
  children = undefined,
  ...props
}: ParagraphProps) {
  return (
    <Text className={className} style={style} {...props}>
      {children}
    </Text>
  );
}

export const Paragraph = React.memo(ParagraphImpl);
