import React from "react";
import {
  Image,
  type ImageProps,
  type ImageResizeMode,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
} from "react-native";

export interface ImgProps extends Omit<ImageProps, "source"> {
  readonly source: ImageSourcePropType;
  readonly className?: string;
  readonly style?: StyleProp<ImageStyle>;
  readonly resizeMode?: ImageResizeMode;
}

function ImgImpl({
  source,
  className = "w-full h-full",
  style = undefined,
  resizeMode = "cover",
  ...props
}: ImgProps) {
  return (
    <Image
      source={source}
      className={className}
      style={style}
      resizeMode={resizeMode}
      {...props}
    />
  );
}

export const Img = React.memo(ImgImpl);
