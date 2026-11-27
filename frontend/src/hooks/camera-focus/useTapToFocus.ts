import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  Animated,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from "react-native";

import { hapticsService } from "../../services/haptics/hapticsService";
import type {
  CameraControllerHandle,
  FocusPointState,
} from "../../types/camera";

export interface UseTapToFocusResult {
  readonly focusPoint: FocusPointState | null;
  readonly scaleAnim: Animated.Value;
  readonly opacityAnim: Animated.Value;
  readonly dripAnim: Animated.Value;
  readonly handleTapToFocus: (event: GestureResponderEvent) => Promise<void>;
  readonly handleFocusLayout: (event: LayoutChangeEvent) => void;
}

interface ScopedFocusPoint extends FocusPointState {
  readonly sessionKey: string;
}

export function useTapToFocus(
  cameraRef: RefObject<CameraControllerHandle | null>,
  enabled: boolean = true,
  sessionKey: string = "",
): UseTapToFocusResult {
  const [focusPoint, setFocusPoint] = useState<ScopedFocusPoint | null>(null);
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const [opacityAnim] = useState(() => new Animated.Value(0));
  const [dripAnim] = useState(() => new Animated.Value(0));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reqIdRef = useRef(0);
  const bounds = useRef({ width: 0, height: 0 });

  useEffect(
    () => () => {
      ++reqIdRef.current;
      if (timerRef.current) clearTimeout(timerRef.current);
      scaleAnim.stopAnimation();
      opacityAnim.stopAnimation();
      dripAnim.stopAnimation();
      opacityAnim.setValue(0);
    },
    [enabled, sessionKey, scaleAnim, opacityAnim, dripAnim],
  );

  const handleFocusLayout = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      bounds.current = { width: layout.width, height: layout.height };
    },
    [],
  );

  const handleTapToFocus = useCallback(
    async (event: GestureResponderEvent) => {
      const camera = cameraRef.current;
      if (!enabled || typeof camera?.focusAtPoint !== "function") return;
      const { locationX: x, locationY: y } = event?.nativeEvent ?? {};
      const { width, height } = bounds.current;
      if (!Number.isFinite(x) || !Number.isFinite(y) || !width || !height)
        return;
      const id = ++reqIdRef.current;
      if (timerRef.current) clearTimeout(timerRef.current);
      opacityAnim.stopAnimation();
      scaleAnim.stopAnimation();
      dripAnim.stopAnimation();
      const displayPoint: ScopedFocusPoint = {
        x: Math.max(54, Math.min(width - 54, x)),
        y: Math.max(40, Math.min(height - 60, y)),
        focused: false,
        sessionKey,
      };
      setFocusPoint(displayPoint);
      hapticsService.selection();
      scaleAnim.setValue(1.2);
      opacityAnim.setValue(1);
      dripAnim.setValue(0);
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 130,
        useNativeDriver: true,
      }).start();
      Animated.timing(dripAnim, {
        toValue: 1,
        duration: 550,
        useNativeDriver: true,
      }).start();
      // Also dismiss if a native focus request never settles.
      const dismiss = () => {
        if (reqIdRef.current !== id) return;
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 260,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished && reqIdRef.current === id) {
            ++reqIdRef.current;
            setFocusPoint(null);
          }
        });
      };
      timerRef.current = setTimeout(dismiss, 4000);
      try {
        const focused = await camera.focusAtPoint({ x, y, width, height });
        if (reqIdRef.current !== id) return;
        if (timerRef.current) clearTimeout(timerRef.current);
        if (focused !== true) {
          dismiss();
          return;
        }
        setFocusPoint({ ...displayPoint, focused: true });
        timerRef.current = setTimeout(dismiss, 1200);
      } catch (error) {
        if (reqIdRef.current !== id) return;
        if (timerRef.current) clearTimeout(timerRef.current);
        console.warn("No se pudo enfocar:", error);
        dismiss();
      }
    },
    [cameraRef, enabled, sessionKey, opacityAnim, scaleAnim, dripAnim],
  );

  return {
    focusPoint:
      enabled && focusPoint?.sessionKey === sessionKey ? focusPoint : null,
    scaleAnim,
    opacityAnim,
    dripAnim,
    handleTapToFocus,
    handleFocusLayout,
  };
}
