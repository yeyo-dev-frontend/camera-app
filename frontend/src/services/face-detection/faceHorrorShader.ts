import {
  FilterMode,
  MipmapMode,
  Skia,
  TileMode,
  type SkCanvas,
  type SkImage,
  type SkMatrix,
  type SkPaint,
  type SkRect,
  type SkRuntimeEffect,
  type SkShader,
} from "@shopify/react-native-skia";

import type {
  DetectedFaceLandmarks,
  FaceEffectMode,
} from "../../types/faceDetection";
import type { FrameGeometry } from "../../types/filters";
import { HORROR_FACE_WARP_SKSL } from "./horrorFaceWarpSksl.ts";

// Mode ids understood by HORROR_FACE_WARP_SKSL.
const FACE_MODE_CODES: Partial<Record<FaceEffectMode, number>> = {
  possessed: 1,
  smile: 2,
  wraith: 3,
  demon: 4,
  skull: 5,
  faceless: 6,
};

/** Number of radial samples of the face outline sent to the shader. */
export const FACE_OUTLINE_SAMPLES = 24;

/**
 * Turns the ML Kit face contour into a radial profile: for each of
 * FACE_OUTLINE_SAMPLES directions around the contour's centre, how far the
 * outline is (in output pixels). The shader uses it as a mould so the mask
 * colour follows the real silhouette instead of a fixed oval. Returns null
 * when no usable contour is available.
 */
export function computeFaceOutlineProfile(
  contour: readonly { x: number; y: number }[] | undefined,
  outW: number,
  outH: number,
): { cx: number; cy: number; radii: number[] } | null {
  "worklet";
  if (!contour || contour.length < 8) return null;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < contour.length; i++) {
    cx += contour[i].x * outW;
    cy += contour[i].y * outH;
  }
  cx /= contour.length;
  cy /= contour.length;
  const radii: number[] = [];
  for (let k = 0; k < FACE_OUTLINE_SAMPLES; k++) {
    const a = -Math.PI + ((k + 0.5) / FACE_OUTLINE_SAMPLES) * Math.PI * 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let best = 0;
    for (let i = 0; i < contour.length; i++) {
      const p = contour[i];
      const q = contour[(i + 1) % contour.length];
      const ax = p.x * outW - cx;
      const ay = p.y * outH - cy;
      const ex = q.x * outW - cx - ax;
      const ey = q.y * outH - cy - ay;
      // Solve ray (t*dx, t*dy) = a + u*e for t >= 0, u in [0,1].
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-6) continue;
      const t = (ax * ey - ay * ex) / den;
      const u = (ax * dy - ay * dx) / den;
      if (t > 0 && u >= 0 && u <= 1 && t > best) best = t;
    }
    radii.push(best);
  }
  // Fill any direction the ray missed with its neighbours.
  for (let k = 0; k < FACE_OUTLINE_SAMPLES; k++) {
    if (radii[k] > 0) continue;
    const prev = radii[(k + FACE_OUTLINE_SAMPLES - 1) % FACE_OUTLINE_SAMPLES];
    const next = radii[(k + 1) % FACE_OUTLINE_SAMPLES];
    radii[k] = Math.max(prev, next);
  }
  if (radii.some((r) => !(r > 0))) return null;
  return { cx, cy, radii };
}

declare global {
  var __horrorFaceWarpEffect: SkRuntimeEffect | null | undefined;
}

export function getHorrorFaceWarpEffect(): SkRuntimeEffect | null {
  "worklet";
  if (globalThis.__horrorFaceWarpEffect !== undefined) {
    return globalThis.__horrorFaceWarpEffect;
  }
  try {
    globalThis.__horrorFaceWarpEffect =
      Skia.RuntimeEffect.Make(HORROR_FACE_WARP_SKSL) ?? null;
  } catch {
    globalThis.__horrorFaceWarpEffect = null;
  }
  return globalThis.__horrorFaceWarpEffect;
}

export function buildUprightImageMatrix(
  srcW: number,
  srcH: number,
  outW: number,
  outH: number,
  source: FrameGeometry | null,
): SkMatrix {
  "worklet";
  const m = Skia.Matrix();
  if (!source) {
    m.scale(outW / Math.max(1, srcW), outH / Math.max(1, srcH));
    return m;
  }
  m.translate(outW * 0.5, outH * 0.5);
  m.scale(
    (outW / Math.max(1, source.width)) * (source.mirrored ? -1 : 1),
    outH / Math.max(1, source.height),
  );
  if (source.rotation !== 0) {
    m.rotate((source.rotation * Math.PI) / 180);
  }
  m.translate(-srcW * 0.5, -srcH * 0.5);
  return m;
}

export function createHorrorWarpShader(
  skImage: SkImage,
  srcW: number,
  srcH: number,
  outW: number,
  outH: number,
  source: FrameGeometry | null,
  face: DetectedFaceLandmarks,
  mode: FaceEffectMode,
  phase: number,
): SkShader | null {
  "worklet";
  const modeCode = FACE_MODE_CODES[mode] ?? 0;
  if (modeCode === 0) return null;

  const effect = getHorrorFaceWarpEffect();
  if (!effect) return null;

  const matrix = buildUprightImageMatrix(srcW, srcH, outW, outH, source);
  let imageShader: SkShader | null = null;
  try {
    imageShader = skImage.makeShaderOptions(
      TileMode.Clamp,
      TileMode.Clamp,
      FilterMode.Linear,
      MipmapMode.None,
      matrix,
    );
    if (!imageShader) return null;

    const fw = face.bounds.width * outW;
    const fh = face.bounds.height * outH;
    const fx = face.bounds.x * outW;
    const fy = face.bounds.y * outH;
    const lx = face.leftEye.x * outW;
    const ly = face.leftEye.y * outH;
    const rx = face.rightEye.x * outW;
    const ry = face.rightEye.y * outH;
    const mx = face.mouth.x * outW;
    const my = face.mouth.y * outH;
    const angleRad = Math.atan2(ry - ly, Math.max(1, rx - lx));
    const eyeRadius = Math.max(8, Math.hypot(rx - lx, ry - ly) * 0.25);

    const uniforms = [
      outW,
      outH,
      modeCode,
      phase,
      fx + fw * 0.5,
      fy + fh * 0.5,
      fw * 0.5,
      fh * 0.5,
      Math.cos(angleRad),
      Math.sin(angleRad),
      lx,
      ly,
      rx,
      ry,
      mx,
      my,
      eyeRadius,
      face.mouth.openness,
    ];
    const outline = computeFaceOutlineProfile(face.faceContour, outW, outH);
    uniforms.push(
      outline ? 1 : 0,
      outline ? outline.cx : fx + fw * 0.5,
      outline ? outline.cy : fy + fh * 0.5,
    );
    for (let k = 0; k < FACE_OUTLINE_SAMPLES; k++) {
      uniforms.push(outline ? outline.radii[k] : 0);
    }

    return effect.makeShaderWithChildren(uniforms, [imageShader]);
  } catch {
    return null;
  } finally {
    imageShader?.dispose();
    matrix.dispose();
  }
}

export function drawHorrorWarpedBaseImage(
  canvas: SkCanvas,
  paint: SkPaint,
  dstRect: SkRect,
  skImage: SkImage,
  srcW: number,
  srcH: number,
  outW: number,
  outH: number,
  source: FrameGeometry | null,
  face: DetectedFaceLandmarks,
  mode: FaceEffectMode,
  phase: number,
): boolean {
  "worklet";
  const warpShader = createHorrorWarpShader(
    skImage,
    srcW,
    srcH,
    outW,
    outH,
    source,
    face,
    mode,
    phase,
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
