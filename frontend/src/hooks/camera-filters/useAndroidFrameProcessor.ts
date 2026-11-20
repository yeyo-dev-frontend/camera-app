import type { SkPicture } from "@shopify/react-native-skia";
import { useCallback, useMemo } from "react";
import type { LayoutChangeEvent } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import {
  useFrameOutput,
  type CameraFrameOutput,
  type Frame,
} from "react-native-vision-camera";
import {
  createSynchronizable,
  type Synchronizable,
} from "react-native-worklets";

import {
  drawAndroidFrame,
  type AndroidFrameLayout,
  type FrameRenderCallback,
} from "./drawAndroidFrame";
import { useAndroidPictureState } from "./useAndroidPictureState";

const FRAME_TARGET_RESOLUTION = { width: 640, height: 480 };

export interface AndroidFrameMeta {
  readonly orientation: string;
  readonly isMirrored: boolean;
  readonly frameWidth: number;
  readonly frameHeight: number;
}

export interface UseAndroidFrameProcessorResult {
  readonly picture: SharedValue<SkPicture>;
  readonly frameOutput: CameraFrameOutput;
  readonly handleLayout: (event: LayoutChangeEvent) => void;
  readonly sizeSync: Synchronizable<AndroidFrameLayout>;
  readonly metaSync: Synchronizable<AndroidFrameMeta>;
}

export function useAndroidFrameProcessor(
  renderFrame: FrameRenderCallback,
): UseAndroidFrameProcessorResult {
  const sizeSync = useMemo(
    () => createSynchronizable<AndroidFrameLayout>({ width: 0, height: 0 }),
    [],
  );
  const metaSync = useMemo(
    () =>
      createSynchronizable<AndroidFrameMeta>({
        orientation: "up",
        isMirrored: false,
        frameWidth: 0,
        frameHeight: 0,
      }),
    [],
  );
  const { picture, pending, present } = useAndroidPictureState();

  const handleFrame = useCallback(
    (frame: Frame) => {
      "worklet";
      metaSync.setBlocking({
        orientation: frame.orientation,
        isMirrored: Boolean(frame.isMirrored),
        frameWidth: frame.width,
        frameHeight: frame.height,
      });
      const layout = sizeSync.getBlocking();
      if (!layout.width || !layout.height || pending.getBlocking()) {
        frame.dispose();
        return;
      }
      drawAndroidFrame(frame, layout, renderFrame, pending, present);
    },
    [metaSync, sizeSync, pending, renderFrame, present],
  );

  const frameOutput = useFrameOutput({
    pixelFormat: "rgb",
    targetResolution: FRAME_TARGET_RESOLUTION,
    allowDeferredStart: false,
    dropFramesWhileBusy: true,
    onFrame: handleFrame,
  });

  const handleLayout = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      const cur = sizeSync.getBlocking();
      if (cur.width !== layout.width || cur.height !== layout.height) {
        sizeSync.setBlocking({ width: layout.width, height: layout.height });
      }
    },
    [sizeSync],
  );

  return { picture, frameOutput, handleLayout, sizeSync, metaSync };
}
