import { useEffect, useRef, type RefObject } from "react";
import type { CameraController } from "react-native-vision-camera";

import {
  resolveNativeExposureBias,
  resolveNativeZoom,
} from "../../utils/cameraHardwareControls";

export interface ControllerHolder {
  readonly controller?: CameraController;
}

export interface ExposureCapabilitySource {
  readonly supportsExposureBias?: boolean;
  readonly minExposureBias?: number;
  readonly maxExposureBias?: number;
}

export interface UseNativeHardwareSyncParams {
  readonly holderRef: RefObject<ControllerHolder | null>;
  readonly started: boolean;
  readonly isActive?: boolean;
  readonly hasError?: boolean;
  readonly hasTorch: boolean;
  readonly enableTorch: boolean;
  readonly skipInitialTorchOff?: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly exposureDevice?: ExposureCapabilitySource | null;
  readonly onTorchError?: (error: unknown) => void;
}

export function useNativeHardwareSync({
  holderRef,
  started,
  isActive = true,
  hasError = false,
  hasTorch,
  enableTorch,
  skipInitialTorchOff = false,
  zoom,
  exposureBias,
  exposureDevice,
  onTorchError,
}: UseNativeHardwareSyncParams): void {
  const torchRequested = useRef(false);

  useEffect(() => {
    if (!started) torchRequested.current = false;
  }, [started]);

  useEffect(() => {
    const ctrl = holderRef.current?.controller;
    if (!started || !isActive || hasError || !hasTorch || !ctrl) return;
    if (skipInitialTorchOff && !enableTorch && !torchRequested.current) return;
    torchRequested.current = enableTorch;
    ctrl.setTorchMode(enableTorch ? "on" : "off").catch((error) => {
      onTorchError?.(error);
    });
  }, [
    holderRef,
    started,
    isActive,
    hasError,
    hasTorch,
    enableTorch,
    skipInitialTorchOff,
    onTorchError,
  ]);

  useEffect(() => {
    const ctrl = holderRef.current?.controller;
    if (!started || !isActive || hasError || !ctrl) return;
    const targetZoom = resolveNativeZoom(zoom, {
      minZoom: ctrl.minZoom,
      maxZoom: ctrl.maxZoom,
    });
    ctrl.setZoom(targetZoom).catch(() => {});
  }, [holderRef, started, isActive, hasError, zoom]);

  const supportsExposureBias = exposureDevice?.supportsExposureBias;
  const minExposureBias = exposureDevice?.minExposureBias;
  const maxExposureBias = exposureDevice?.maxExposureBias;

  useEffect(() => {
    const ctrl = holderRef.current?.controller;
    if (!started || !isActive || hasError || !ctrl) return;
    const caps = exposureDevice
      ? { supportsExposureBias, minExposureBias, maxExposureBias }
      : {
          supportsExposureBias: ctrl.device?.supportsExposureBias,
          minExposureBias: ctrl.device?.minExposureBias,
          maxExposureBias: ctrl.device?.maxExposureBias,
        };
    const targetEv = resolveNativeExposureBias(exposureBias, caps);
    if (targetEv !== null) {
      ctrl.setExposureBias(targetEv).catch(() => {});
    }
  }, [
    holderRef,
    started,
    isActive,
    hasError,
    exposureBias,
    exposureDevice,
    supportsExposureBias,
    minExposureBias,
    maxExposureBias,
  ]);
}
