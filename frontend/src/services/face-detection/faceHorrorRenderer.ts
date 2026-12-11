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
  drawBlackTears,
  drawDemonEyes,
  drawDemonHorns,
  drawSkullDetails,
} from "./faceHorrorExtras.ts";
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
    const anchor = TEXTURE_ANCHORS[mode];
    if (activeTexture && anchor) {
      drawAlignedMultiplyTexture(
        canvas,
        paint,
        activeTexture,
        anchor,
        face.leftEye.x * outW,
        face.leftEye.y * outH,
        face.rightEye.x * outW,
        face.rightEye.y * outH,
        face.mouth.x * outW,
        face.mouth.y * outH,
      );
    }

    if (mode === "demon") {
      drawDemonEyes(canvas, paint, rect, face, outW, outH, phase);
      drawDemonHorns(canvas, paint, face, outW, outH);
    } else if (mode === "skull") {
      drawSkullDetails(canvas, paint, rect, face, outW, outH);
    } else if (mode !== "faceless") {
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
    }
    if (mode === "possessed" && !face.eyesClosed) {
      drawBlackTears(canvas, paint, face, outW, outH, phase);
    }
    // Faceless has no mouth to open; the skull draws its own teeth.
    if (mode !== "faceless" && mode !== "skull") {
      drawMouthAbyss(canvas, paint, rect, face, outW, outH);
    }

    if (mode === "wraith") {
      drawWraithAura(canvas, paint, rect, face, outW, outH);
    }
  } finally {
    rect.dispose();
    paint.dispose();
  }
}
