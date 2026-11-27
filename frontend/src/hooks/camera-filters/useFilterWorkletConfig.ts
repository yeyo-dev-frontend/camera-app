import { useImage, type SkImage } from "@shopify/react-native-skia";
import { useEffect, useMemo } from "react";
import {
  createSynchronizable,
  type Synchronizable,
} from "react-native-worklets";

import { HORROR_ASSETS } from "../../constants/theme";
import type { CameraFacing } from "../../types/camera";
import type {
  DetectedFaceLandmarks,
  FaceEffectMode,
  FaceHorrorTextures,
} from "../../types/faceDetection";
import type { ResolvedFilter } from "../../types/filters";

export interface NativeFilterRenderConfig {
  readonly activeFilter: ResolvedFilter;
  readonly facing: CameraFacing;
  readonly mirrorFront: boolean;
  readonly showParanormalOverlay: boolean;
  readonly faceEffect: FaceEffectMode;
  readonly handprint: SkImage | null;
  readonly faceTextures: FaceHorrorTextures;
}

export interface SmoothFaceState {
  readonly face: DetectedFaceLandmarks | null;
  readonly frameCount: number;
}

export interface UseFilterWorkletConfigParams {
  readonly activeFilter: ResolvedFilter;
  readonly facing: CameraFacing;
  readonly mirrorFront: boolean;
  readonly showParanormalOverlay: boolean;
  readonly faceEffect: FaceEffectMode;
}

export interface UseFilterWorkletConfigResult {
  readonly renderConfig: Synchronizable<NativeFilterRenderConfig>;
  readonly smoothTracker: Synchronizable<SmoothFaceState>;
}

export function useFilterWorkletConfig({
  activeFilter,
  facing,
  mirrorFront,
  showParanormalOverlay,
  faceEffect,
}: UseFilterWorkletConfigParams): UseFilterWorkletConfigResult {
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
    () => createSynchronizable<SmoothFaceState>({ face: null, frameCount: 0 }),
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

  return { renderConfig, smoothTracker };
}
