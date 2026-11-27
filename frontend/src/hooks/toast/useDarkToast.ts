import { useCallback, useEffect, useRef, useState } from "react";
import { Animated } from "react-native";

import { TOAST_DURATION_MS } from "../../constants/theme";

export interface UseDarkToastResult {
  readonly toastMessage: string | null;
  readonly toastAnim: Animated.Value;
  readonly showToast: (message: string) => void;
}

export function useDarkToast(): UseDarkToastResult {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastAnim] = useState(() => new Animated.Value(0));
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastIdRef = useRef(0);

  useEffect(() => {
    const idRef = toastIdRef;
    const timer = timeoutRef;
    return () => {
      idRef.current += 1;
      if (timer.current) clearTimeout(timer.current);
      toastAnim.stopAnimation();
    };
  }, [toastAnim]);

  const showToast = useCallback(
    (message: string) => {
      const id = ++toastIdRef.current;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      toastAnim.stopAnimation();
      setToastMessage(message);
      Animated.timing(toastAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();

      timeoutRef.current = setTimeout(() => {
        if (toastIdRef.current !== id) return;
        Animated.timing(toastAnim, {
          toValue: 0,
          duration: 280,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished && toastIdRef.current === id) {
            setToastMessage(null);
          }
        });
      }, TOAST_DURATION_MS);
    },
    [toastAnim],
  );

  return { toastMessage, toastAnim, showToast };
}
