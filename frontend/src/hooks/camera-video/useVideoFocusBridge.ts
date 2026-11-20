import type { CameraView } from "expo-camera";
import { useImperativeHandle, useRef, type Ref, type RefObject } from "react";

import type { CameraControllerHandle } from "../../types/camera";

export interface UseVideoFocusBridgeResult {
  readonly viewRef: RefObject<CameraView | null>;
  readonly autofocus: "off";
}

// Expo Camera has no public point-of-interest focus API. Do not report
// successful tap focus by merely toggling the iOS-only autofocus mode.
export function useVideoFocusBridge(
  cameraRef: Ref<CameraControllerHandle | null> | null,
): UseVideoFocusBridgeResult {
  const viewRef = useRef<CameraView | null>(null);
  useImperativeHandle(
    cameraRef,
    () => ({
      recordAsync: (opts) => {
        if (!viewRef.current)
          throw new Error("La cámara todavía no está lista.");
        return viewRef.current.recordAsync(opts);
      },
      stopRecording: () => viewRef.current?.stopRecording(),
    }),
    [],
  );
  return { viewRef, autofocus: "off" };
}
