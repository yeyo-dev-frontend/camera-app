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
  /**
   * True while a capture is being processed. The JS thread is busy then and
   * detections can be 1–2 s apart, so the renderer keeps the last face instead
   * of letting it expire (detections keep moving it when they arrive).
   */
  readonly held?: boolean;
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
    () =>
      createSynchronizable({ mirrorFront: true, paused: false, held: false }),
    [],
  );
  const mlKitFaceSync = useMemo(
    () =>
      createSynchronizable<MlKitLiveFaceSnapshot>({ face: null, updatedAt: 0 }),
    [],
  );

  useEffect(() => {
    // Only a hidden preview pauses detection. While a capture is processed the
    // mask keeps tracking the face; pausing then made it vanish for seconds.
    faceRuntimeSync.setBlocking({
      mirrorFront,
      paused: !isActive,
      held: isBusy,
    });
    const current = mlKitFaceSync.getBlocking();
    if (!isActive) {
      // The face may be gone when the preview comes back: do not resurrect it.
      if (current.face) mlKitFaceSync.setBlocking({ face: null, updatedAt: 0 });
      return;
    }
    if (!current.face) return;
    // Restart the staleness clock when a capture ends, so the first new
    // detection has time to arrive before the mask expires.
    mlKitFaceSync.setBlocking({
      face: current.face,
      updatedAt: isBusy ? current.updatedAt : Date.now(),
      held: isBusy,
    });
  }, [faceRuntimeSync, mlKitFaceSync, mirrorFront, isActive, isBusy]);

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
        mlKitFaceSync.setBlocking({
          face,
          updatedAt: timestamp,
          held: faceRuntimeSync.getBlocking().held,
        });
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
