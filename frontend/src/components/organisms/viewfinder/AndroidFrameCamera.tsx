import { Canvas, Picture } from "@shopify/react-native-skia";
import React from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import type { FrameRenderCallback } from "../../../hooks/camera-filters/drawAndroidFrame";
import {
  useAndroidCameraSession,
  type UseAndroidCameraSessionProps,
} from "../../../hooks/camera-filters/useAndroidCameraSession";
import { Box } from "../../atoms";

export interface AndroidFrameCameraProps extends Omit<
  UseAndroidCameraSessionProps,
  "renderFrame"
> {
  readonly style?: StyleProp<ViewStyle>;
  readonly onFrame: FrameRenderCallback;
  readonly pixelFormat?: string;
  readonly targetResolution?: { width: number; height: number };
  readonly enablePreviewSizedOutputBuffers?: boolean;
}

function AndroidFrameCameraImpl({
  style,
  onFrame: renderFrame,

  pixelFormat: _pixelFormat,
  targetResolution: _targetResolution,
  enablePreviewSizedOutputBuffers: _enablePreviewSizedOutputBuffers,
  ...sessionProps
}: AndroidFrameCameraProps) {
  void _pixelFormat;
  void _targetResolution;
  void _enablePreviewSizedOutputBuffers;
  const { picture, handleLayout } = useAndroidCameraSession({
    ...sessionProps,
    renderFrame,
  });

  return (
    <Box style={style} onLayout={handleLayout}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Picture picture={picture} />
      </Canvas>
    </Box>
  );
}

export const AndroidFrameCamera = React.memo(AndroidFrameCameraImpl);
