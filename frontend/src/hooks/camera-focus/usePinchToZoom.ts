import { useCallback, useEffect, useMemo, useRef } from "react";
import type {
  GestureResponderEvent,
  GestureResponderHandlers,
} from "react-native";

import { clampZoomFactor } from "../../utils/cameraHardwareControls";

const ZOOM_DETENT = 0.1;
const TAP_SLOP_PX = 10;

export interface UsePinchToZoomParams {
  readonly zoom: number;
  readonly enabled: boolean;
  readonly onZoom: (value: number) => void;
  readonly onTap: (event: GestureResponderEvent) => void;
}

function touchDistance(event: GestureResponderEvent): number | null {
  const touches = event.nativeEvent.touches;
  if (!touches || touches.length < 2) return null;
  const [a, b] = touches;
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
}

/**
 * Two-finger pinch zooms the camera; a single still tap keeps focusing.
 * Uses the core responder system, so no extra native gesture library is
 * needed. Zoom changes are snapped to 0.1x steps to avoid flooding the
 * camera, haptics and settings sync with every pixel of movement.
 */
export function usePinchToZoom({
  zoom,
  enabled,
  onZoom,
  onTap,
}: UsePinchToZoomParams): GestureResponderHandlers {
  const gesture = useRef({
    startDistance: 0,
    startZoom: 1,
    lastZoom: 1,
    pinched: false,
    startX: 0,
    startY: 0,
    moved: false,
  });
  const zoomRef = useRef(zoom);
  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  const handleGrant = useCallback((event: GestureResponderEvent) => {
    const g = gesture.current;
    g.pinched = false;
    g.moved = false;
    g.startDistance = 0;
    g.startX = event.nativeEvent.pageX;
    g.startY = event.nativeEvent.pageY;
  }, []);

  const handleMove = useCallback(
    (event: GestureResponderEvent) => {
      const g = gesture.current;
      const distance = touchDistance(event);
      if (distance === null) {
        const dx = event.nativeEvent.pageX - g.startX;
        const dy = event.nativeEvent.pageY - g.startY;
        if (Math.hypot(dx, dy) > TAP_SLOP_PX) g.moved = true;
        return;
      }
      if (!g.pinched || g.startDistance === 0) {
        g.pinched = true;
        g.startDistance = Math.max(1, distance);
        g.startZoom = zoomRef.current;
        g.lastZoom = zoomRef.current;
        return;
      }
      const raw = clampZoomFactor(g.startZoom * (distance / g.startDistance));
      const snapped = Math.round(raw / ZOOM_DETENT) * ZOOM_DETENT;
      const next = clampZoomFactor(snapped);
      if (Math.abs(next - g.lastZoom) >= ZOOM_DETENT / 2) {
        g.lastZoom = next;
        onZoom(next);
      }
    },
    [onZoom],
  );

  const handleRelease = useCallback(
    (event: GestureResponderEvent) => {
      const g = gesture.current;
      if (!g.pinched && !g.moved) onTap(event);
      g.pinched = false;
      g.startDistance = 0;
    },
    [onTap],
  );

  return useMemo(
    () => ({
      onStartShouldSetResponder: () => enabled,
      onMoveShouldSetResponder: () => enabled,
      onResponderTerminationRequest: () => false,
      onResponderGrant: handleGrant,
      onResponderMove: handleMove,
      onResponderRelease: handleRelease,
      onResponderTerminate: () => {
        gesture.current.pinched = false;
        gesture.current.startDistance = 0;
      },
    }),
    [enabled, handleGrant, handleMove, handleRelease],
  );
}
