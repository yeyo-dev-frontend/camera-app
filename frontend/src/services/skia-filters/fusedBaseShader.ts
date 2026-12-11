import {
  FilterMode,
  MipmapMode,
  Skia,
  TileMode,
  type SkCanvas,
  type SkImage,
  type SkPaint,
  type SkRuntimeEffect,
} from "@shopify/react-native-skia";

import type { FrameGeometry, ResolvedFilter } from "../../types/filters";
import { buildUprightImageMatrix } from "../face-detection/faceHorrorShader.ts";
import {
  CHROMATIC_CYAN_FALLBACK,
  CHROMATIC_RED_FALLBACK,
} from "./chromaticMatrices.ts";

/**
 * Colour grading + chromatic aberration in a single GPU pass.
 *
 * The layered path drew the camera image three times per frame (graded base,
 * then a red and a cyan copy blended with Screen). This shader samples the
 * image three times inside one draw instead, which removes two full-screen
 * passes and their blending. Maths mirror Skia's colour-matrix filter
 * (unpremultiplied input, 0..1 translation, clamp, premultiply) and the
 * Screen blend mode (s + d - s*d on premultiplied colour).
 */
const FUSED_BASE_SKSL = `
uniform shader image;
uniform float2 size;
uniform float shift;
uniform float layers;
uniform float4 b0; uniform float4 b1; uniform float4 b2; uniform float4 b3; uniform float4 bt;
uniform float4 r0; uniform float4 r1; uniform float4 r2; uniform float4 r3; uniform float4 rt;
uniform float4 c0; uniform float4 c1; uniform float4 c2; uniform float4 c3; uniform float4 ct;

half4 grade(half4 src, float4 m0, float4 m1, float4 m2, float4 m3, float4 t) {
  float4 c = float4(src);
  if (c.a > 0.0) { c.rgb /= c.a; }
  float4 o = float4(dot(m0, c), dot(m1, c), dot(m2, c), dot(m3, c)) + t;
  o = clamp(o, 0.0, 1.0);
  return half4(o.rgb * o.a, o.a);
}

half4 layer(float2 p, float dx, float4 m0, float4 m1, float4 m2, float4 m3, float4 t) {
  float2 q = float2(p.x - dx, p.y);
  if (q.x < 0.0 || q.x > size.x || q.y < 0.0 || q.y > size.y) { return half4(0.0); }
  return grade(image.eval(q), m0, m1, m2, m3, t);
}

half4 main(float2 p) {
  half4 d = grade(image.eval(p), b0, b1, b2, b3, bt);
  if (layers > 0.5) {
    half4 s = layer(p, shift, r0, r1, r2, r3, rt);
    d = s + d - s * d;
    s = layer(p, -shift, c0, c1, c2, c3, ct);
    d = s + d - s * d;
  }
  return d;
}
`;

declare global {
  var __darkFusedBaseEffect: SkRuntimeEffect | null | undefined;
}

function getFusedBaseEffect(): SkRuntimeEffect | null {
  "worklet";
  if (globalThis.__darkFusedBaseEffect !== undefined) {
    return globalThis.__darkFusedBaseEffect;
  }
  try {
    globalThis.__darkFusedBaseEffect =
      Skia.RuntimeEffect.Make(FUSED_BASE_SKSL) ?? null;
  } catch {
    globalThis.__darkFusedBaseEffect = null;
  }
  return globalThis.__darkFusedBaseEffect;
}

function pushMatrix(out: number[], m: readonly number[]): void {
  "worklet";
  // Skia colour matrices are 4 rows of [r, g, b, a, translate].
  for (let row = 0; row < 4; row++) {
    out.push(m[row * 5], m[row * 5 + 1], m[row * 5 + 2], m[row * 5 + 3]);
  }
  out.push(m[4], m[9], m[14], m[19]);
}

/**
 * Draws the graded base image plus chromatic aberration in one pass.
 * Returns false (drawing nothing) when the runtime effect is unavailable so
 * the caller can fall back to the layered path.
 */
export function drawFusedBaseImage(
  canvas: SkCanvas,
  skImage: SkImage,
  srcW: number,
  srcH: number,
  outW: number,
  outH: number,
  paint: SkPaint,
  filter: ResolvedFilter,
  source: FrameGeometry | null,
): boolean {
  "worklet";
  const effect = getFusedBaseEffect();
  if (!effect) return false;
  const layers = filter.chromaticShift > 0;
  const shift = layers
    ? Math.max(0, Math.round((outW / 1080) * filter.chromaticShift))
    : 0;
  const uniforms: number[] = [outW, outH, shift, layers ? 1 : 0];
  pushMatrix(uniforms, filter.colorMatrix);
  pushMatrix(
    uniforms,
    filter.chromaticRedMatrix ?? CHROMATIC_RED_FALLBACK(filter.intensity),
  );
  pushMatrix(
    uniforms,
    filter.chromaticCyanMatrix ?? CHROMATIC_CYAN_FALLBACK(filter.intensity),
  );

  const matrix = buildUprightImageMatrix(srcW, srcH, outW, outH, source);
  const rect = Skia.XYWHRect(0, 0, outW, outH);
  let imageShader = null;
  let shader = null;
  try {
    imageShader = skImage.makeShaderOptions(
      TileMode.Clamp,
      TileMode.Clamp,
      FilterMode.Linear,
      MipmapMode.None,
      matrix,
    );
    if (!imageShader) return false;
    shader = effect.makeShaderWithChildren(uniforms, [imageShader]);
    if (!shader) return false;
    paint.setShader(shader);
    canvas.drawRect(rect, paint);
    return true;
  } catch {
    return false;
  } finally {
    paint.setShader(null);
    shader?.dispose();
    imageShader?.dispose();
    rect.dispose();
    matrix.dispose();
  }
}
