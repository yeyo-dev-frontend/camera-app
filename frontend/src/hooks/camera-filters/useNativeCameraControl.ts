import { useEffect, useImperativeHandle, useRef, type RefObject } from "react";
import type {
  CameraPhotoOutput,
  FocusOptions,
} from "react-native-vision-camera";

import type {
  CameraControllerHandle,
  CameraFacing,
  FlashMode,
  FocusViewPoint,
} from "../../types/camera";
import {
  resolveNativeExposureBias,
  resolveNativeZoom,
} from "../../utils/cameraHardwareControls";
import type { NativeSessionHandle } from "./useAndroidCameraSession";

export interface UseNativeCameraControlParams {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly session: RefObject<NativeSessionHandle | null>;
  readonly ready: RefObject<boolean>;
  readonly started: boolean;
  readonly isActive: boolean;
  readonly error: string;
  readonly hasFlash: boolean;
  readonly hasTorch: boolean;
  readonly flash: FlashMode;
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly facing: CameraFacing;
  readonly mirrorFront: boolean;
  readonly photoOutput: CameraPhotoOutput;
}

export function useNativeCameraControl({
  cameraRef,
  session,
  ready,
  started,
  isActive,
  error,
  hasFlash,
  hasTorch,
  flash,
  enableTorch,
  zoom,
  exposureBias,
  facing,
  mirrorFront,
  photoOutput,
}: UseNativeCameraControlParams): void {
  const torchRequested = useRef(false);

  useEffect(() => {
    if (!started) torchRequested.current = false;
  }, [started]);

  useEffect(() => {
    const ctrl = session.current?.controller;
    if (!started || !isActive || error || !hasTorch || !ctrl) return;
    if (!enableTorch && !torchRequested.current) return;
    torchRequested.current = enableTorch;
    ctrl.setTorchMode(enableTorch ? "on" : "off").catch(() => {});
  }, [session, started, isActive, error, hasTorch, enableTorch]);

  useEffect(() => {
    const ctrl = session.current?.controller;
    if (!started || !isActive || error || !ctrl) return;
    const targetZoom = resolveNativeZoom(zoom, {
      minZoom: ctrl.minZoom,
      maxZoom: ctrl.maxZoom,
    });
    ctrl.setZoom(targetZoom).catch(() => {});
  }, [session, started, isActive, error, zoom]);

  useEffect(() => {
    const ctrl = session.current?.controller;
    if (!started || !isActive || error || !ctrl) return;
    const targetEv = resolveNativeExposureBias(exposureBias, {
      supportsExposureBias: ctrl.device?.supportsExposureBias,
      minExposureBias: ctrl.device?.minExposureBias,
      maxExposureBias: ctrl.device?.maxExposureBias,
    });
    if (targetEv !== null) {
      ctrl.setExposureBias(targetEv).catch(() => {});
    }
  }, [session, started, isActive, error, exposureBias]);

  useImperativeHandle(
    cameraRef,
    () => ({
      async takePictureAsync() {
        if (!ready.current || !isActive)
          throw new Error("La cámara todavía no está lista.");
        const photo = await photoOutput.capturePhotoToFile(
          { flashMode: hasFlash ? flash : "off" },
          {},
        );
        const uri = photo.filePath.startsWith("file://")
          ? photo.filePath
          : `file://${photo.filePath}`;
        return { uri, flipHorizontal: facing === "front" && !mirrorFront };
      },
      async focusAtPoint(viewPoint: FocusViewPoint) {
        if (!ready.current || !isActive || !session.current?.focusTo)
          return false;
        const opts: FocusOptions = {
          responsiveness: "snappy",
          adaptiveness: "continuous",
          autoResetAfter: 5,
        };
        const point =
          facing === "front" && !mirrorFront
            ? { ...viewPoint, x: viewPoint.width - viewPoint.x }
            : viewPoint;
        await session.current.focusTo(point, opts);
        return true;
      },
    }),
    [
      ready,
      session,
      photoOutput,
      flash,
      hasFlash,
      facing,
      mirrorFront,
      isActive,
    ],
  );
}
