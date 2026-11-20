import { Skia, type SkPicture } from "@shopify/react-native-skia";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useSharedValue, type SharedValue } from "react-native-reanimated";
import {
  createSynchronizable,
  type Synchronizable,
} from "react-native-worklets";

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
  const mounted = useRef(true);
  const retiredRef = useRef<SkPicture | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const current = picture.get();
      picture.set(empty);
      if (retiredRef.current && retiredRef.current !== empty) {
        retiredRef.current.dispose();
        retiredRef.current = null;
      }
      if (current && current !== empty) current.dispose();
    };
  }, [picture, empty]);

  const present = useCallback(
    (next: SkPicture) => {
      try {
        if (mounted.current) {
          const prev = picture.get();
          picture.set(next);
          if (retiredRef.current && retiredRef.current !== empty)
            retiredRef.current.dispose();
          retiredRef.current = prev !== empty ? prev : null;
        } else {
          next.dispose();
        }
      } finally {
        pending.setBlocking(false);
      }
    },
    [picture, pending, empty],
  );

  return { picture, pending, present };
}
