import { useCallback, useRef, useState } from "react";

import { syncCameraSettings } from "../../services/api/paranormalApiService";
import { hapticsService } from "../../services/haptics/hapticsService";
import type { FaceEffectMode } from "../../types/faceDetection";
import type { RemoteCameraSettings } from "../../types/camera";
import { selectUntouchedSettings } from "../../utils/settingsHydration";
import {
  clampExposureBias,
  clampZoomFactor,
} from "../../utils/cameraHardwareControls";

export interface UseCameraOpticsStateResult {
  readonly zoom: number;
  readonly exposureBias: number;
  readonly faceEffect: FaceEffectMode;
  readonly setZoom: (value: number) => void;
  readonly stepZoom: (delta: number) => void;
  readonly setExposureBias: (value: number) => void;
  readonly stepExposureBias: (delta: number) => void;
  readonly setFaceEffect: (value: FaceEffectMode) => void;
  readonly resetOptics: () => void;
  readonly hydrateOptics: (zoom?: number, exposureBias?: number) => void;
}

export function useCameraOpticsState(): UseCameraOpticsStateResult {
  const [zoom, setZoomState] = useState<number>(1);
  const [exposureBias, setExposureBiasState] = useState<number>(0);
  const [faceEffect, setFaceEffectState] = useState<FaceEffectMode>("off");
  const zoomRef = useRef<number>(1);
  const exposureBiasRef = useRef<number>(0);
  const changedKeys = useRef(new Set<keyof RemoteCameraSettings>());

  const hydrateOptics = useCallback(
    (nextZoom?: number, nextExposureBias?: number) => {
      const untouched = selectUntouchedSettings(
        { zoom: nextZoom, exposureBias: nextExposureBias },
        changedKeys.current,
      );
      nextZoom = untouched.zoom;
      nextExposureBias = untouched.exposureBias;
      if (typeof nextZoom === "number") {
        const clamped = clampZoomFactor(nextZoom);
        zoomRef.current = clamped;
        setZoomState(clamped);
      }
      if (typeof nextExposureBias === "number") {
        const clamped = clampExposureBias(nextExposureBias);
        exposureBiasRef.current = clamped;
        setExposureBiasState(clamped);
      }
    },
    [],
  );

  const setZoom = useCallback((value: number) => {
    changedKeys.current.add("zoom");
    const next = clampZoomFactor(value);
    zoomRef.current = next;
    hapticsService.selection();
    setZoomState(next);
    syncCameraSettings({ zoom: next });
  }, []);

  const stepZoom = useCallback((delta: number) => {
    changedKeys.current.add("zoom");
    const next = clampZoomFactor(zoomRef.current + delta);
    zoomRef.current = next;
    hapticsService.selection();
    setZoomState(next);
    syncCameraSettings({ zoom: next });
  }, []);

  const setExposureBias = useCallback((value: number) => {
    changedKeys.current.add("exposureBias");
    const next = clampExposureBias(value);
    exposureBiasRef.current = next;
    hapticsService.selection();
    setExposureBiasState(next);
    syncCameraSettings({ exposureBias: next });
  }, []);

  const stepExposureBias = useCallback((delta: number) => {
    changedKeys.current.add("exposureBias");
    const next = clampExposureBias(exposureBiasRef.current + delta);
    exposureBiasRef.current = next;
    hapticsService.selection();
    setExposureBiasState(next);
    syncCameraSettings({ exposureBias: next });
  }, []);

  const setFaceEffect = useCallback((value: FaceEffectMode) => {
    hapticsService.selection();
    setFaceEffectState(value);
  }, []);

  const resetOptics = useCallback(() => {
    changedKeys.current.add("zoom");
    changedKeys.current.add("exposureBias");
    zoomRef.current = 1;
    exposureBiasRef.current = 0;
    hapticsService.selection();
    setZoomState(1);
    setExposureBiasState(0);
    setFaceEffectState("off");
    syncCameraSettings({ zoom: 1, exposureBias: 0 });
  }, []);

  return {
    zoom,
    exposureBias,
    faceEffect,
    setZoom,
    stepZoom,
    setExposureBias,
    stepExposureBias,
    setFaceEffect,
    resetOptics,
    hydrateOptics,
  };
}
