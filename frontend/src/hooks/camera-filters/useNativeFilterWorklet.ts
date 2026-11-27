import {
  Skia,
  useImage,
  type SkImage,
  type SkPaint,
} from "@shopify/react-native-skia";
import { useCallback, useEffect, useMemo } from "react";
import { Platform } from "react-native";
import type { Frame } from "react-native-vision-camera";
import {
  createSynchronizable,
  scheduleOnRN,
  type Synchronizable,
} from "react-native-worklets";

import { HORROR_ASSETS } from "../../constants/theme";
import {
  smoothFaceLandmarks,
  type DetectedFaceLandmarks,
  type FaceEffectMode,
} from "../../services/face-detection/faceDetectorWorklet";
import {
  drawFaceHorrorEffect,
  type FaceHorrorTextures,
} from "../../services/face-detection/faceHorrorRenderer";
import { createHorrorWarpShader } from "../../services/face-detection/faceHorrorShader";
import {
  drawParanormalOverlay,
  drawPhotoFilter,
} from "../../services/filterRenderer";
import type { CameraFacing } from "../../types/camera";
import type { ResolvedFilter } from "../../types/filters";
import { getFrameGeometry } from "../../utils/frameGeometry";
import type { FrameDrawContext, FrameRenderCallback } from "./drawAndroidFrame";
import type { MlKitLiveFaceSnapshot } from "./useNativeCameraLifecycle";

const isAndroid = Platform.OS === "android";
const MLKIT_STALE_FACE_MS = 450;

export interface UseNativeFilterWorkletParams {
  readonly activeFilter: ResolvedFilter;
  readonly facing: CameraFacing;
  readonly mirrorFront: boolean;
  readonly showParanormalOverlay: boolean;
  readonly faceEffect: FaceEffectMode;
  readonly mlKitFaceSync: Synchronizable<MlKitLiveFaceSnapshot>;
  readonly reportError: (cause: unknown) => void;
}

interface NativeFilterRenderConfig {
  readonly activeFilter: ResolvedFilter;
  readonly facing: CameraFacing;
  readonly mirrorFront: boolean;
  readonly showParanormalOverlay: boolean;
  readonly faceEffect: FaceEffectMode;
  readonly handprint: SkImage | null;
  readonly faceTextures: FaceHorrorTextures;
}

interface SmoothFaceState {
  readonly face: DetectedFaceLandmarks | null;
  readonly frameCount: number;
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
  const handprint = useImage(HORROR_ASSETS.ghostHandprint as number);
  const possessedTex = useImage(HORROR_ASSETS.facePossessed as number);
  const smileTex = useImage(HORROR_ASSETS.faceSmile as number);
  const wraithTex = useImage(HORROR_ASSETS.faceWraith as number);

  const renderConfig = useMemo(
    () =>
      createSynchronizable<NativeFilterRenderConfig>({
        activeFilter,
        facing,
        mirrorFront,
        showParanormalOverlay,
        faceEffect,
        handprint: null,
        faceTextures: { possessed: null, smile: null, wraith: null },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const smoothTracker = useMemo(
    () =>
      createSynchronizable<SmoothFaceState>({
        face: null,
        frameCount: 0,
      }),
    [],
  );

  useEffect(() => {
    renderConfig.setBlocking({
      activeFilter,
      facing,
      mirrorFront,
      showParanormalOverlay,
      faceEffect,
      handprint,
      faceTextures: {
        possessed: possessedTex,
        smile: smileTex,
        wraith: wraithTex,
      },
    });
  }, [
    renderConfig,
    activeFilter,
    facing,
    mirrorFront,
    showParanormalOverlay,
    faceEffect,
    handprint,
    possessedTex,
    smileTex,
    wraithTex,
  ]);

  useEffect(() => {
    smoothTracker.setBlocking({ face: null, frameCount: 0 });
  }, [smoothTracker, faceEffect, facing, mirrorFront]);

  return useCallback(
    (frame: Frame, render: (draw: (ctx: FrameDrawContext) => void) => void) => {
      "worklet";
      try {
        const cfg = renderConfig.getBlocking();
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
            const prevSmooth = smoothTracker.getBlocking();
            const nextFrameCount = prevSmooth.frameCount + 1;
            phase = (nextFrameCount % 120) / 120;
            const live = mlKitFaceSync.getBlocking();
            const isFresh =
              live.face !== null &&
              Date.now() - live.updatedAt < MLKIT_STALE_FACE_MS;
            if (isFresh && live.face) {
              let alpha = 0.48;
              if (prevSmooth.face) {
                const delta =
                  Math.abs(live.face.bounds.x - prevSmooth.face.bounds.x) +
                  Math.abs(live.face.bounds.y - prevSmooth.face.bounds.y) +
                  Math.abs(
                    live.face.bounds.width - prevSmooth.face.bounds.width,
                  );
                alpha = delta < 0.02 ? 0.3 : delta > 0.1 ? 0.68 : 0.48;
              }
              activeFace = smoothFaceLandmarks(
                prevSmooth.face,
                live.face,
                alpha,
              );
            }
            smoothTracker.setBlocking({
              face: activeFace,
              frameCount: nextFrameCount,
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
              filter: cfg.activeFilter,
              source: sourceGeo,
              renderBaseImage:
                faceToRender && activeEffect !== "off"
                  ? (paint: SkPaint) => {
                      "worklet";
                      const warpShader = createHorrorWarpShader(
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
                      if (!warpShader) return false;
                      try {
                        paint.setShader(warpShader);
                        canvas.drawRect(dstRect, paint);
                        return true;
                      } finally {
                        paint.setShader(null);
                        warpShader.dispose();
                      }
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
                        {
                          phase: currentPhase,
                          textures: activeTextures,
                        },
                      );
                    }
                  : undefined,
            });
            if (cfg.showParanormalOverlay && cfg.activeFilter.id !== "original")
              drawParanormalOverlay(canvas, cfg.handprint, outW, outH);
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
