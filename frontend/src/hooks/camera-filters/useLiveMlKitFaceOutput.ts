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
import { createDeferredDisposal } from "./deferredDisposal";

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
  const faceResource = useMemo(() => {
    if (!faceDetectionEnabled) return null;
    const lifetime = createDeferredDisposal(() => {
      try {
        (output as { dispose?: () => void } | null)?.dispose?.();
      } catch {
        // Native session teardown may have already released the output.
      }
    }, FACE_OUTPUT_DISPOSE_DELAY_MS);
    const output = createLiveMlKitFaceOutput({
      facing,
      mirrorFront: true,
      getMirrorFront: () => faceRuntimeSync.getBlocking().mirrorFront,
      shouldIgnore: () =>
        !lifetime.isActive() || faceRuntimeSync.getBlocking().paused,
      onFaceDetected(face, timestamp) {
        if (!lifetime.isActive() || faceRuntimeSync.getBlocking().paused) {
          return;
        }
        // A single missed detection (blink, motion blur) should not make the
        // mask vanish: keep the last face and let the staleness window in
        // the renderer retire it if the face is really gone.
        if (!face) return;
        mlKitFaceSync.setBlocking({ face, updatedAt: timestamp });
      },
      onError(err) {
        if (!lifetime.isActive()) return;
        console.warn("ML Kit face detector:", err);
      },
    });
    return output ? { output, lifetime } : null;
  }, [faceDetectionEnabled, facing, faceRuntimeSync, mlKitFaceSync]);

  useEffect(() => {
    if (!faceResource) {
      mlKitFaceSync.setBlocking({ face: null, updatedAt: 0 });
      return;
    }
    faceResource.lifetime.activate();
    return () => {
      mlKitFaceSync.setBlocking({ face: null, updatedAt: 0 });
      // Defer native ML Kit / executor disposal so child useCameraSession can
      // stop and detach the CameraX ImageAnalysis stream before close().
      faceResource.lifetime.deactivate();
    };
  }, [faceResource, mlKitFaceSync]);

  return { faceOutput: faceResource?.output ?? null, mlKitFaceSync };
}
