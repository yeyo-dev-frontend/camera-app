import { Skia, type SkPaint } from "@shopify/react-native-skia";
import { useCallback } from "react";
import { Platform } from "react-native";
import type { Frame } from "react-native-vision-camera";
import { scheduleOnRN, type Synchronizable } from "react-native-worklets";

import {
  estimateFaceMotion,
  extrapolateFace,
  resolveDetectionAlpha,
  smoothFaceLandmarks,
  STILL_FACE_MOTION,
} from "../../services/face-detection/faceLandmarkSmoother";
import { drawFaceHorrorEffect } from "../../services/face-detection/faceHorrorRenderer";
import { drawHorrorWarpedBaseImage } from "../../services/face-detection/faceHorrorShader";
import { drawPhotoFilter } from "../../services/filterRenderer";
import type { CameraFacing } from "../../types/camera";
import type {
  DetectedFaceLandmarks,
  FaceEffectMode,
} from "../../types/faceDetection";
import type { ResolvedFilter } from "../../types/filters";
import { getFrameGeometry } from "../../utils/frameGeometry";
import type { FrameDrawContext, FrameRenderCallback } from "./drawAndroidFrame";
import { useFilterWorkletConfig } from "./useFilterWorkletConfig";
import type { MlKitLiveFaceSnapshot } from "./useLiveMlKitFaceOutput";

const isAndroid = Platform.OS === "android";
// ML Kit with contours delivers only ~3 detections per second on mid-range
// phones (gaps of 300–500 ms are normal, longer while the JS thread is busy).
// A shorter window made the mask blink off between detections.
const MLKIT_STALE_FACE_MS = 1200;
// Typical time between the camera frame and ML Kit's result on mid-range phones.
const MLKIT_LATENCY_MS = 50;

export interface UseNativeFilterWorkletParams {
  readonly activeFilter: ResolvedFilter;
  readonly facing: CameraFacing;
  readonly mirrorFront: boolean;
  readonly showParanormalOverlay: boolean;
  readonly faceEffect: FaceEffectMode;
  readonly mlKitFaceSync: Synchronizable<MlKitLiveFaceSnapshot>;
  readonly reportError: (cause: unknown) => void;
}

export function useNativeFilterWorklet({
  activeFilter,
  facing,
  mirrorFront,
  showParanormalOverlay,
  faceEffect,
  mlKitFaceSync,
  reportError,
}: UseNativeFilterWorkletParams): FrameRenderCallback {
  const { renderConfig, smoothTracker } = useFilterWorkletConfig({
    activeFilter,
    facing,
    mirrorFront,
    showParanormalOverlay,
    faceEffect,
  });

  return useCallback(
    (frame: Frame, render: (draw: (ctx: FrameDrawContext) => void) => void) => {
      "worklet";
      try {
        const cfg = renderConfig.getBlocking();
        // Set by the Android frame processor when the phone cannot keep up:
        // drop the two costliest per-pixel effects from the preview only.
        const liveFilter = globalThis.__darkLiveLite
          ? { ...cfg.activeFilter, chromaticShift: 0, grainOpacity: 0 }
          : cfg.activeFilter;
        render(({ canvas, frameTexture }) => {
          const geo = getFrameGeometry(
            frame.width,
            frame.height,
            frame.orientation,
            frame.isMirrored,
          );
          const sourceGeo = {
            ...geo,
            mirrored:
              frame.isMirrored !== (cfg.facing === "front" && !cfg.mirrorFront),
          };
          const scale = 2048 / Math.max(geo.width, geo.height);
          const outW = Math.round(geo.width * scale);
          const outH = Math.round(geo.height * scale);
          const srcRect = Skia.XYWHRect(0, 0, frame.width, frame.height);
          const dstRect = Skia.XYWHRect(0, 0, outW, outH);

          let activeFace: DetectedFaceLandmarks | null = null;
          let phase = 0.35;
          if (cfg.faceEffect !== "off") {
            const prev = smoothTracker.getBlocking();
            const nextFrameCount = prev.frameCount + 1;
            phase = (nextFrameCount % 120) / 120;
            const live = mlKitFaceSync.getBlocking();
            const now = Date.now();
            const isFresh =
              live.face !== null &&
              (live.held === true ||
                now - live.updatedAt < MLKIT_STALE_FACE_MS);
            let filtered: DetectedFaceLandmarks | null = null;
            let motion = STILL_FACE_MOTION;
            let detectedAt = 0;
            if (isFresh && live.face) {
              if (live.updatedAt !== prev.updatedAt || !prev.face) {
                // Smooth once per new ML Kit detection (not once per frame),
                // then learn how fast the face moves.
                filtered =
                  smoothFaceLandmarks(
                    prev.face,
                    live.face,
                    resolveDetectionAlpha(prev.face, live.face),
                  ) ?? live.face;
                motion = estimateFaceMotion(
                  prev.face,
                  filtered,
                  live.updatedAt - prev.updatedAt,
                  prev.motion,
                );
              } else {
                filtered = prev.face;
                motion = prev.motion;
              }
              if (!filtered) filtered = live.face;
              detectedAt = live.updatedAt;
              // Detections describe a frame captured a little earlier; push
              // the mask forward along the motion so it does not trail.
              activeFace = extrapolateFace(
                filtered,
                motion,
                now - detectedAt + MLKIT_LATENCY_MS,
              );
            }
            smoothTracker.setBlocking({
              face: filtered,
              frameCount: nextFrameCount,
              updatedAt: detectedAt,
              motion,
            });
          }

          canvas.save();
          try {
            if (!isAndroid) {
              canvas.translate(frame.width / 2, frame.height / 2);
              canvas.rotate(-geo.rotation, 0, 0);
              if (frame.isMirrored) canvas.scale(-1, 1);
              canvas.translate(-geo.width / 2, -geo.height / 2);
            }
            canvas.scale(geo.width / outW, geo.height / outH);
            const faceToRender = activeFace;
            const activeEffect = cfg.faceEffect;
            const activeTextures = cfg.faceTextures;
            const currentPhase = phase;
            drawPhotoFilter({
              canvas,
              skImage: frameTexture,
              srcRect,
              dstRect,
              outW,
              outH,
              filter: liveFilter,
              source: sourceGeo,
              renderBaseImage:
                faceToRender && activeEffect !== "off"
                  ? (paint: SkPaint) => {
                      "worklet";
                      return drawHorrorWarpedBaseImage(
                        canvas,
                        paint,
                        dstRect,
                        frameTexture,
                        frame.width,
                        frame.height,
                        outW,
                        outH,
                        sourceGeo,
                        faceToRender,
                        activeEffect,
                        currentPhase,
                      );
                    }
                  : undefined,
              onAfterBaseImage:
                faceToRender && activeEffect !== "off"
                  ? () => {
                      "worklet";
                      drawFaceHorrorEffect(
                        canvas,
                        faceToRender,
                        activeEffect,
                        outW,
                        outH,
                        { phase: currentPhase, textures: activeTextures },
                      );
                    }
                  : undefined,
            });
          } finally {
            canvas.restore();
            srcRect.dispose();
            dstRect.dispose();
          }
        });
      } catch (cause) {
        scheduleOnRN(reportError, String(cause));
      } finally {
        frame.dispose();
      }
    },
    [renderConfig, smoothTracker, mlKitFaceSync, reportError],
  );
}
