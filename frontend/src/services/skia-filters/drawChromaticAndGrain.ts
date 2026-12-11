import {
  BlendMode,
  FilterMode,
  MipmapMode,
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
import {
  CHROMATIC_CYAN_FALLBACK,
  CHROMATIC_RED_FALLBACK,
} from "./chromaticMatrices.ts";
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
    filter.chromaticRedMatrix ?? CHROMATIC_RED_FALLBACK(filter.intensity),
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
    filter.chromaticCyanMatrix ?? CHROMATIC_CYAN_FALLBACK(filter.intensity),
  );
}

const GRAIN_TILE = 256;

// Fractal noise is evaluated per pixel on every frame, which is costly on
// mid/low-end GPUs. The grain is static anyway, so bake one seamless tile
// once (stitched noise) and repeat it: a single texture lookup per pixel.
function bakeGrainShader(): SkShader | null {
  "worklet";
  const noise = Skia.Shader.MakeFractalNoise(
    0.65,
    0.65,
    2,
    13,
    GRAIN_TILE,
    GRAIN_TILE,
  );
  const surface = Skia.Surface.Make(GRAIN_TILE, GRAIN_TILE);
  if (!surface) return noise;
  const tilePaint = Skia.Paint();
  const tileRect = Skia.XYWHRect(0, 0, GRAIN_TILE, GRAIN_TILE);
  let tile: SkImage | null = null;
  try {
    tilePaint.setShader(noise);
    surface.getCanvas().drawRect(tileRect, tilePaint);
    surface.flush();
    tile = surface.makeImageSnapshot();
    const baked = tile.makeShaderOptions(
      TileMode.Repeat,
      TileMode.Repeat,
      FilterMode.Nearest,
      MipmapMode.None,
    );
    noise.dispose();
    return baked;
  } catch {
    return noise;
  } finally {
    tile?.dispose();
    tileRect.dispose();
    tilePaint.dispose();
    surface.dispose();
  }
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
    const noiseShader = (globalThis.__darkNoiseShader ??= bakeGrainShader());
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
