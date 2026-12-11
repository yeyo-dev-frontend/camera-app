import {
  BlendMode,
  FilterMode,
  MipmapMode,
  Skia,
  type SkCanvas,
  type SkImage,
  type SkPaint,
} from "@shopify/react-native-skia";

import type {
  ActiveFaceEffectMode,
  FaceHorrorTextures,
} from "../../types/faceDetection";

export interface TextureAnchorConfig {
  readonly eyeMidX: number;
  readonly eyeY: number;
  readonly eyeSpan: number;
  readonly eyeToMouth: number;
  readonly opacity: number;
}

// Measured exact UV anchors on the 512x512 Multiply SFX textures
export const TEXTURE_ANCHORS: Partial<
  Record<ActiveFaceEffectMode, TextureAnchorConfig>
> = {
  possessed: {
    eyeMidX: 0.499,
    eyeY: 0.301,
    eyeSpan: 0.426,
    eyeToMouth: 0.455,
    opacity: 0.94,
  },
  smile: {
    eyeMidX: 0.499,
    eyeY: 0.325,
    eyeSpan: 0.431,
    eyeToMouth: 0.427,
    opacity: 0.92,
  },
  wraith: {
    eyeMidX: 0.499,
    eyeY: 0.369,
    eyeSpan: 0.371,
    eyeToMouth: 0.39,
    opacity: 0.95,
  },
};

export function resolveActiveFaceTexture(
  mode: ActiveFaceEffectMode,
  textures: FaceHorrorTextures | null | undefined,
): SkImage | null | undefined {
  "worklet";
  if (!textures) return null;
  if (mode === "possessed") return textures.possessed;
  if (mode === "smile") return textures.smile;
  if (mode === "wraith") return textures.wraith;
  // Procedural masks (demon, skull, faceless) have no texture.
  return null;
}

export function drawAlignedMultiplyTexture(
  canvas: SkCanvas,
  paint: SkPaint,
  texture: SkImage,
  anchor: TextureAnchorConfig,
  lx: number,
  ly: number,
  rx: number,
  ry: number,
  mx: number,
  my: number,
): void {
  "worklet";
  const texW = texture.width();
  const texH = texture.height();
  if (texW <= 0 || texH <= 0) return;

  const eyeMidX = (lx + rx) * 0.5;
  const eyeMidY = (ly + ry) * 0.5;
  const eyeDist = Math.max(12, Math.hypot(rx - lx, ry - ly));
  const angleDeg = (Math.atan2(ry - ly, Math.max(1, rx - lx)) * 180) / Math.PI;
  const eyeToMouth = Math.max(
    eyeDist * 0.65,
    Math.hypot(mx - eyeMidX, my - eyeMidY),
  );

  const scaleX = eyeDist / (anchor.eyeSpan * texW);
  const rawScaleY = eyeToMouth / (anchor.eyeToMouth * texH);
  const scaleY = Math.min(scaleX * 1.28, Math.max(scaleX * 0.78, rawScaleY));

  const src = Skia.XYWHRect(0, 0, texW, texH);
  const dst = Skia.XYWHRect(
    -anchor.eyeMidX * texW,
    -anchor.eyeY * texH,
    texW,
    texH,
  );

  canvas.save();
  try {
    canvas.translate(eyeMidX, eyeMidY);
    canvas.rotate(angleDeg, 0, 0);
    canvas.scale(scaleX, scaleY);
    paint.reset();
    paint.setAntiAlias(true);
    paint.setBlendMode(BlendMode.Multiply);
    paint.setAlphaf(anchor.opacity);
    canvas.drawImageRectOptions(
      texture,
      src,
      dst,
      FilterMode.Linear,
      MipmapMode.None,
      paint,
    );
  } finally {
    canvas.restore();
    src.dispose();
    dst.dispose();
  }
}
