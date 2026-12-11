import {
  BlendMode,
  Skia,
  type SkCanvas,
  type SkHostRect,
  type SkImage,
  type SkPaint,
  type SkRect,
  type SkShader,
} from "@shopify/react-native-skia";

import type { FrameGeometry, ResolvedFilter } from "../../types/filters";
import { drawOrientedImage } from "./drawBaseImage.ts";

declare global {
  var __darkNoiseShader: SkShader | null | undefined;
}

function drawShiftedChannel(
  canvas: SkCanvas,
  skImage: SkImage,
  srcRect: SkRect,
  drawRect: SkHostRect,
  paint: SkPaint,
  source: FrameGeometry | null,
  outW: number,
  outH: number,
  offsetX: number,
  matrix: number[],
): void {
  "worklet";
  const cf = Skia.ColorFilter.MakeMatrix(matrix);
  try {
    paint.setColorFilter(cf);
    drawRect.setXYWH(offsetX, 0, outW, outH);
    drawOrientedImage(canvas, skImage, srcRect, drawRect, paint, source);
  } finally {
    paint.setColorFilter(null);
    cf.dispose();
  }
}

export function drawChromaticAberration(
  canvas: SkCanvas,
  skImage: SkImage,
  srcRect: SkRect,
  drawRect: SkHostRect,
  paint: SkPaint,
  source: FrameGeometry | null,
  outW: number,
  outH: number,
  filter: ResolvedFilter,
): void {
  "worklet";
  if (filter.chromaticShift <= 0) return;
  const shift = Math.max(0, Math.round((outW / 1080) * filter.chromaticShift));
  paint.setBlendMode(BlendMode.Screen);
  drawShiftedChannel(
    canvas,
    skImage,
    srcRect,
    drawRect,
    paint,
    source,
    outW,
    outH,
    shift,
    filter.chromaticRedMatrix ?? [
      0.95,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0.32 * filter.intensity,
      0,
    ],
  );
  drawShiftedChannel(
    canvas,
    skImage,
    srcRect,
    drawRect,
    paint,
    source,
    outW,
    outH,
    -shift,
    filter.chromaticCyanMatrix ?? [
      0,
      0,
      0,
      0,
      0,
      0,
      0.32,
      0,
      0,
      0,
      0,
      0,
      0.95,
      0,
      0,
      0,
      0,
      0,
      0.3 * filter.intensity,
      0,
    ],
  );
}

export function drawFilmGrain(
  canvas: SkCanvas,
  dstRect: SkRect,
  paint: SkPaint,
  filter: ResolvedFilter,
): void {
  "worklet";
  if (filter.grainOpacity <= 0) return;
  try {
    const noiseShader = (globalThis.__darkNoiseShader ??=
      Skia.Shader.MakeFractalNoise(0.65, 0.65, 2, 13, 0, 0));
    if (!noiseShader) return;
    const grainCf = Skia.ColorFilter.MakeMatrix(
      filter.grainMatrix ?? [
        0.33,
        0.33,
        0.33,
        0,
        0,
        0.33,
        0.33,
        0.33,
        0,
        0,
        0.33,
        0.33,
        0.33,
        0,
        0,
        0,
        0,
        0,
        filter.grainOpacity * 0.55,
        0,
      ],
    );
    try {
      paint.setShader(noiseShader);
      paint.setBlendMode(BlendMode.Overlay);
      paint.setColorFilter(grainCf);
      canvas.drawRect(dstRect, paint);
    } finally {
      paint.setColorFilter(null);
      paint.setShader(null);
      grainCf.dispose();
    }
  } catch {}
}
