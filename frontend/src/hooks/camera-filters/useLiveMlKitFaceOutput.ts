import { useEffect, useMemo } from "react";
import type { CameraOutput } from "react-native-vision-camera";
import {
  createSynchronizable,
  type Synchronizable,
} from "react-native-worklets";

import { createLiveMlKitFaceOutput } from "../../services/face-detection/mlKitFaceDetector";
import type { CameraFacing } from "../../types/camera";
import type {
  DetectedFaceLandmarks,
  FaceEffectMode,
} from "../../types/faceDetection";

export interface MlKitLiveFaceSnapshot {
  readonly face: DetectedFaceLandmarks | null;
  readonly updatedAt: number;
}

export interface UseLiveMlKitFaceOutputParams {
  readonly facing: CameraFacing;
  readonly faceEffect: FaceEffectMode;
  readonly mirrorFront: boolean;
  readonly isActive: boolean;
  readonly isBusy: boolean;
}

export interface UseLiveMlKitFaceOutputResult {
  readonly faceOutput: CameraOutput | null;
  readonly mlKitFaceSync: Synchronizable<MlKitLiveFaceSnapshot>;
}

const FACE_OUTPUT_DISPOSE_DELAY_MS = 450;

export function useLiveMlKitFaceOutput({
  facing,
  faceEffect,
  mirrorFront,
  isActive,
  isBusy,
}: UseLiveMlKitFaceOutputParams): UseLiveMlKitFaceOutputResult {
  const faceRuntimeSync = useMemo(
    () => createSynchronizable({ mirrorFront: true, paused: false }),
    [],
  );
  const faceAliveSync = useMemo(() => createSynchronizable(false), []);
  const mlKitFaceSync = useMemo(
    () =>
      createSynchronizable<MlKitLiveFaceSnapshot>({ face: null, updatedAt: 0 }),
    [],
  );

  useEffect(() => {
    faceRuntimeSync.setBlocking({
      mirrorFront,
      paused: !isActive || isBusy,
    });
  }, [faceRuntimeSync, mirrorFront, isActive, isBusy]);

  const faceDetectionEnabled = faceEffect !== "off";
  const faceOutput = useMemo<CameraOutput | null>(() => {
    if (!faceDetectionEnabled) return null;
    return createLiveMlKitFaceOutput({
      facing,
      mirrorFront: true,
      getMirrorFront: () => faceRuntimeSync.getBlocking().mirrorFront,
      shouldIgnore: () =>
        !faceAliveSync.getBlocking() || faceRuntimeSync.getBlocking().paused,
      onFaceDetected(face, timestamp) {
        if (
          !faceAliveSync.getBlocking() ||
          faceRuntimeSync.getBlocking().paused
        ) {
          return;
        }
        mlKitFaceSync.setBlocking({ face, updatedAt: timestamp });
      },
      onError(err) {
        if (!faceAliveSync.getBlocking()) return;
        console.warn("ML Kit face detector:", err);
      },
    });
  }, [
    faceDetectionEnabled,
    facing,
    faceRuntimeSync,
    faceAliveSync,
    mlKitFaceSync,
  ]);

  useEffect(() => {
    if (!faceOutput) {
      faceAliveSync.setBlocking(false);
      mlKitFaceSync.setBlocking({ face: null, updatedAt: 0 });
      return;
    }
    faceAliveSync.setBlocking(true);
    return () => {
      faceAliveSync.setBlocking(false);
      mlKitFaceSync.setBlocking({ face: null, updatedAt: 0 });
      // Defer native ML Kit / executor disposal so child useCameraSession can
      // stop and detach the CameraX ImageAnalysis stream before close().
      setTimeout(() => {
        try {
          (faceOutput as { dispose?: () => void }).dispose?.();
        } catch {}
      }, FACE_OUTPUT_DISPOSE_DELAY_MS);
    };
  }, [faceOutput, faceAliveSync, mlKitFaceSync]);

  return { faceOutput, mlKitFaceSync };
}
