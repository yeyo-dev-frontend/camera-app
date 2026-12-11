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
  var __darkScanlineShaders: Record<string, SkShader> | undefined;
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

const MAX_CACHED_SCANLINE_SHADERS = 8;

// One repeating 1px-wide tile replaces hundreds of drawRect calls per frame.
// Shaders are cached per worklet runtime (camera thread and JS thread each
// keep their own copy) and keyed by the pattern they encode.
function getScanlineShader(
  step: number,
  thickness: number,
  color: string,
): SkShader | null {
  "worklet";
  const cache = (globalThis.__darkScanlineShaders ??= {});
  const key = `${step}|${thickness}|${color}`;
  const cached = cache[key];
  if (cached) return cached;
  const keys = Object.keys(cache);
  if (keys.length >= MAX_CACHED_SCANLINE_SHADERS) {
    for (const k of keys) {
      cache[k]?.dispose();
      delete cache[k];
    }
  }
  const surface = Skia.Surface.Make(1, step);
  if (!surface) return null;
  const tilePaint = Skia.Paint();
  const tileRect = Skia.XYWHRect(0, 0, 1, thickness);
  let tile: SkImage | null = null;
  try {
    tilePaint.setColor(Skia.Color(color));
    tilePaint.setAntiAlias(false);
    surface.getCanvas().drawRect(tileRect, tilePaint);
    surface.flush();
    tile = surface.makeImageSnapshot();
    const shader = tile.makeShaderOptions(
      TileMode.Repeat,
      TileMode.Repeat,
      FilterMode.Nearest,
      MipmapMode.None,
    );
    cache[key] = shader;
    return shader;
  } finally {
    tile?.dispose();
    tileRect.dispose();
    tilePaint.dispose();
    surface.dispose();
  }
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
  const color =
    filter.scanlineColor ?? `rgba(0, 0, 0, ${filter.scanlineOpacity})`;
  const shader = getScanlineShader(step, thickness, color);
  if (!shader) return;
  try {
    paint.setShader(shader);
    drawRect.setXYWH(0, 0, outW, outH);
    canvas.drawRect(drawRect, paint);
  } finally {
    paint.setShader(null);
    // The vignette pass reuses this paint and inherits its alpha; keep the
    // scanline colour on it so the look stays identical to the per-row path.
    paint.setColor(Skia.Color(color));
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
