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
// The preview does not need more than ~24 filtered frames per second. Dropping
// the extra frames before copying their pixels cuts CPU/GPU load (and heat)
// on mid/low-end phones that deliver 30 FPS or more.
const LIVE_PREVIEW_MAX_FPS = 24;
const MIN_FRAME_INTERVAL_MS = 1000 / LIVE_PREVIEW_MAX_FPS - 2;

// Adaptive quality: if the preview cannot keep up (frames arrive while the
// previous one is still being drawn), switch to a lighter look until the
// phone recovers. Low light alone lowers the sensor FPS without busy drops,
// so it never triggers this.
const LOAD_WINDOW_MS = 2000;
const LITE_ENTER_FPS = 15;
const LITE_ENTER_WINDOWS = 2;
const LITE_EXIT_WINDOWS = 3;
const LITE_MIN_DURATION_MS = 10000;

interface LiveLoadState {
  windowStart: number;
  rendered: number;
  busyDrops: number;
  strained: number;
  relaxed: number;
  liteSince: number;
}

declare global {
  var __darkLastLiveFrameAt: number | undefined;
  var __darkLiveLoad: LiveLoadState | undefined;
  var __darkLiveLite: boolean | undefined;
}

function trackLiveLoad(now: number, rendered: boolean): void {
  "worklet";
  const st = (globalThis.__darkLiveLoad ??= {
    windowStart: now,
    rendered: 0,
    busyDrops: 0,
    strained: 0,
    relaxed: 0,
    liteSince: 0,
  });
  if (rendered) st.rendered += 1;
  else st.busyDrops += 1;
  const elapsed = now - st.windowStart;
  if (elapsed < LOAD_WINDOW_MS) return;
  const fps = (st.rendered * 1000) / elapsed;
  const strained = fps < LITE_ENTER_FPS && st.busyDrops > st.rendered * 0.5;
  st.strained = strained ? st.strained + 1 : 0;
  st.relaxed = st.busyDrops === 0 ? st.relaxed + 1 : 0;
  if (!globalThis.__darkLiveLite && st.strained >= LITE_ENTER_WINDOWS) {
    globalThis.__darkLiveLite = true;
    st.liteSince = now;
    st.relaxed = 0;
  } else if (
    globalThis.__darkLiveLite &&
    st.relaxed >= LITE_EXIT_WINDOWS &&
    now - st.liteSince >= LITE_MIN_DURATION_MS
  ) {
    globalThis.__darkLiveLite = false;
    st.strained = 0;
  }
  st.windowStart = now;
  st.rendered = 0;
  st.busyDrops = 0;
}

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
      if (!layout.width || !layout.height) {
        frame.dispose();
        return;
      }
      const now = Date.now();
      if (pending.getBlocking()) {
        trackLiveLoad(now, false);
        frame.dispose();
        return;
      }
      const last = globalThis.__darkLastLiveFrameAt ?? 0;
      if (now - last < MIN_FRAME_INTERVAL_MS) {
        frame.dispose();
        return;
      }
      globalThis.__darkLastLiveFrameAt = now;
      trackLiveLoad(now, true);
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
