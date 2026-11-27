import { Skia, type SkCanvas } from "@shopify/react-native-skia";

import type {
  DetectedFaceLandmarks,
  FaceEffectMode,
  FaceEffectRenderOptions,
} from "../../types/faceDetection";
import {
  drawEyeDarkeningAndGlint,
  drawMouthAbyss,
  drawWraithAura,
} from "./faceHorrorFeatures.ts";
import {
  drawAlignedMultiplyTexture,
  resolveActiveFaceTexture,
  TEXTURE_ANCHORS,
} from "./faceTextureCompositor.ts";

export type {
  FaceEffectRenderOptions,
  FaceHorrorTextures,
} from "../../types/faceDetection";

export function drawFaceHorrorEffect(
  canvas: SkCanvas,
  face: DetectedFaceLandmarks | null | undefined,
  mode: FaceEffectMode,
  outW: number,
  outH: number,
  options?: FaceEffectRenderOptions,
): void {
  "worklet";
  if (!face || mode === "off" || outW <= 0 || outH <= 0) return;

  const phase = options?.phase ?? 0.35;
  const paint = Skia.Paint();
  const rect = Skia.XYWHRect(0, 0, 1, 1);

  try {
    const activeTexture = resolveActiveFaceTexture(mode, options?.textures);
    if (activeTexture) {
      drawAlignedMultiplyTexture(
        canvas,
        paint,
        activeTexture,
        TEXTURE_ANCHORS[mode],
        face.leftEye.x * outW,
        face.leftEye.y * outH,
        face.rightEye.x * outW,
        face.rightEye.y * outH,
        face.mouth.x * outW,
        face.mouth.y * outH,
      );
    }

    drawEyeDarkeningAndGlint(
      canvas,
      paint,
      rect,
      face,
      mode,
      outW,
      outH,
      phase,
    );
    drawMouthAbyss(canvas, paint, rect, face, outW, outH);

    if (mode === "wraith") {
      drawWraithAura(canvas, paint, rect, face, outW, outH);
    }
  } finally {
    rect.dispose();
    paint.dispose();
  }
}
