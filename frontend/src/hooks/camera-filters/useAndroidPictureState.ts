import { Skia, type SkPicture } from "@shopify/react-native-skia";
import { useCallback, useEffect, useMemo } from "react";
import { useSharedValue, type SharedValue } from "react-native-reanimated";
import {
  createSynchronizable,
  type Synchronizable,
} from "react-native-worklets";

import { createPictureLifecycleController } from "./pictureLifecycle";

export interface UseAndroidPictureStateResult {
  readonly picture: SharedValue<SkPicture>;
  readonly pending: Synchronizable<boolean>;
  readonly present: (next: SkPicture) => void;
}

export function useAndroidPictureState(): UseAndroidPictureStateResult {
  const empty = useMemo(() => {
    const recorder = Skia.PictureRecorder();
    recorder.beginRecording();
    const initial = recorder.finishRecordingAsPicture();
    recorder.dispose();
    return initial;
  }, []);
  const picture = useSharedValue<SkPicture>(empty);
  const pending = useMemo(() => createSynchronizable(false), []);

  const lifecycle = useMemo(
    () =>
      createPictureLifecycleController<SkPicture>({
        empty,
        getCurrent: () => picture.get(),
        setCurrent: (next) => {
          picture.set(next);
        },
        ringSize: 4,
        unmountDelayMs: 300,
      }),
    [picture, empty],
  );

  useEffect(() => {
    lifecycle.mount();
    return () => {
      lifecycle.unmount();
    };
  }, [lifecycle]);

  const present = useCallback(
    (next: SkPicture) => {
      try {
        lifecycle.present(next);
      } finally {
        pending.setBlocking(false);
      }
    },
    [lifecycle, pending],
  );

  return { picture, pending, present };
}
