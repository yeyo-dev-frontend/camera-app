import type { SkPicture } from "@shopify/react-native-skia";
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type Ref,
} from "react";
import type { LayoutChangeEvent } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import {
  useCamera,
  VisionCamera,
  type CameraController,
  type CameraDevice,
  type CameraOutput,
  type Constraint,
  type FocusOptions,
  type OrientationSource,
} from "react-native-vision-camera";

import type { CameraFacing, FocusViewPoint } from "../../types/camera";
import { normalizeFocusPoint } from "../../utils/focusGeometry";
import type { FrameRenderCallback } from "./drawAndroidFrame";
import { useAndroidFrameProcessor } from "./useAndroidFrameProcessor";

export interface NativeSessionHandle {
  readonly controller: CameraController | undefined;
  focusTo?: (
    viewPoint: FocusViewPoint,
    options?: FocusOptions,
  ) => Promise<void>;
}

export interface UseAndroidCameraSessionProps {
  readonly ref?: Ref<NativeSessionHandle | null>;
  readonly device: CameraDevice | CameraFacing;
  readonly isActive: boolean;
  readonly outputs: CameraOutput[];
  readonly constraints?: Constraint[];
  readonly orientationSource?: OrientationSource;
  readonly onStarted?: () => void;
  readonly onStopped?: () => void;
  readonly onError?: (error: unknown) => void;
  readonly renderFrame: FrameRenderCallback;
}

export interface UseAndroidCameraSessionResult {
  readonly picture: SharedValue<SkPicture>;
  readonly handleLayout: (event: LayoutChangeEvent) => void;
}

export function useAndroidCameraSession(
  props: UseAndroidCameraSessionProps,
): UseAndroidCameraSessionResult {
  const { ref, device, isActive, outputs, constraints } = props;
  const { orientationSource, onStarted, onStopped, onError, renderFrame } =
    props;
  const { picture, frameOutput, handleLayout, sizeSync, metaSync } =
    useAndroidFrameProcessor(renderFrame);
  const allOutputs = useMemo(
    () => [...outputs, frameOutput],
    [outputs, frameOutput],
  );
  const startedRef = useRef(false);
  const handleStarted = useCallback(() => {
    startedRef.current = true;
    onStarted?.();
  }, [onStarted]);
  const handleStopped = useCallback(() => {
    startedRef.current = false;
    onStopped?.();
  }, [onStopped]);

  const controller = useCamera({
    device,
    isActive,
    outputs: allOutputs,
    mirrorMode: device === "front" ? "on" : "auto",
    constraints,
    orientationSource,
    onStarted: handleStarted,
    onStopped: handleStopped,
    onError,
  });

  // Recover readiness if Fast Refresh or a listener race left an already-active
  // session streaming without re-emitting onStarted.
  useEffect(() => {
    if (!isActive || !controller || startedRef.current) return;
    const syncIfStreaming = () => {
      if (!startedRef.current && metaSync.getBlocking().frameWidth > 0) {
        handleStarted();
      }
    };
    syncIfStreaming();
    const timer = setTimeout(syncIfStreaming, 150);
    return () => clearTimeout(timer);
  }, [isActive, controller, metaSync, handleStarted]);

  useImperativeHandle(
    ref,
    () => ({
      controller,
      async focusTo(viewPoint: FocusViewPoint, options: FocusOptions = {}) {
        if (!controller || !isActive)
          throw new Error("La cámara todavía no está lista.");
        const meta = metaSync.getBlocking();
        if (!meta.frameWidth)
          throw new Error("Todavía no hay un fotograma para enfocar.");
        const pt = normalizeFocusPoint(viewPoint, {
          ...sizeSync.getBlocking(),
          ...meta,
        });
        await controller.focusTo(
          VisionCamera.createNormalizedMeteringPoint(pt.x, pt.y, 0.15),
          options,
        );
      },
    }),
    [controller, isActive, sizeSync, metaSync],
  );

  return { picture, handleLayout };
}
