import { useCallback, useEffect, useMemo, useState } from "react";
import { AppState, type LayoutChangeEvent, type ViewStyle } from "react-native";

import { CAMERA_MODES } from "../../constants/theme";
import type { CameraMode } from "../../types/camera";

export interface UseViewfinderFrameResult {
  readonly photoMode: boolean;
  readonly active: boolean;
  readonly frameStyle: ViewStyle;
  readonly handleLayout: (event: LayoutChangeEvent) => void;
}

export function useViewfinderFrame(
  mode: CameraMode,
  previewModalVisible: boolean,
): UseViewfinderFrameResult {
  const [appActive, setAppActive] = useState(
    AppState.currentState === "active",
  );
  const [viewport, setViewport] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) =>
      setAppActive(s === "active"),
    );
    return () => sub.remove();
  }, []);

  const handleLayout = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      setViewport((p) =>
        p.width === layout.width && p.height === layout.height
          ? p
          : { width: layout.width, height: layout.height },
      );
    },
    [],
  );

  const photoMode = mode === CAMERA_MODES.PICTURE;
  const active = appActive && !previewModalVisible;
  const w = Math.min(viewport.width, (viewport.height * 3) / 4);
  const frameStyle = useMemo<ViewStyle>(
    () =>
      photoMode
        ? { width: w || "100%", aspectRatio: 3 / 4 }
        : { width: "100%", height: viewport.height || "100%" },
    [photoMode, w, viewport.height],
  );

  return { photoMode, active, frameStyle, handleLayout };
}
