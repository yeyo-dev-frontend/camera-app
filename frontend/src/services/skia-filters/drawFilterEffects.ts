import {
  BlendMode,
  Skia,
  TileMode,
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

export function drawScanlines(
  canvas: SkCanvas,
  drawRect: SkHostRect,
  paint: SkPaint,
  outW: number,
  outH: number,
  filter: ResolvedFilter,
): void {
  "worklet";
  if (!filter.scanlines) return;
  const step = Math.max(4, Math.round(outH / 260));
  const thickness = Math.max(1, Math.round(step * 0.42));
  paint.setColor(
    Skia.Color(
      filter.scanlineColor ?? `rgba(0, 0, 0, ${filter.scanlineOpacity})`,
    ),
  );
  for (let y = 0; y < outH; y += step) {
    drawRect.setXYWH(0, y, outW, thickness);
    canvas.drawRect(drawRect, paint);
  }
}

function drawGradientStrip(
  canvas: SkCanvas,
  drawRect: SkHostRect,
  paint: SkPaint,
  shader: SkShader | null,
  x: number,
  w: number,
  outH: number,
): void {
  "worklet";
  if (!shader) return;
  try {
    paint.setShader(shader);
    drawRect.setXYWH(x, 0, w, outH);
    canvas.drawRect(drawRect, paint);
  } finally {
    paint.setShader(null);
    shader.dispose();
  }
}

export function drawEdgeAndVignette(
  canvas: SkCanvas,
  drawRect: SkHostRect,
  paint: SkPaint,
  outW: number,
  outH: number,
  filter: ResolvedFilter,
): void {
  "worklet";
  const clear = Skia.Color("transparent");
  const midY = outH * 0.5;
  if (filter.edgeColors?.length === 3) {
    const leftW = Math.round(outW * 0.1);
    const rightW = Math.round(outW * 0.11);
    drawGradientStrip(
      canvas,
      drawRect,
      paint,
      Skia.Shader.MakeLinearGradient(
        Skia.Point(0, midY),
        Skia.Point(leftW, midY),
        [Skia.Color(filter.edgeColors[0]), clear],
        [0, 1],
        TileMode.Clamp,
      ),
      0,
      leftW,
      outH,
    );
    drawGradientStrip(
      canvas,
      drawRect,
      paint,
      Skia.Shader.MakeLinearGradient(
        Skia.Point(outW - rightW, midY),
        Skia.Point(outW, midY),
        [clear, Skia.Color(filter.edgeColors[2])],
        [0, 1],
        TileMode.Clamp,
      ),
      outW - rightW,
      rightW,
      outH,
    );
  }
  drawGradientStrip(
    canvas,
    drawRect,
    paint,
    Skia.Shader.MakeRadialGradient(
      Skia.Point(outW * 0.5, midY),
      Math.max(outW, outH) * 0.78,
      [clear, Skia.Color(filter.vignetteColor)],
      [0.58, 1],
      TileMode.Clamp,
    ),
    0,
    outW,
    outH,
  );
}
