import type { FrameGeometry } from "../../types/filters";

export type FaceEffectMode = "off" | "possessed" | "smile" | "wraith";

export interface NormalizedPoint {
  readonly x: number;
  readonly y: number;
}

export interface NormalizedBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface DetectedFaceLandmarks {
  readonly bounds: NormalizedBox;
  readonly leftEye: NormalizedPoint;
  readonly rightEye: NormalizedPoint;
  readonly mouth: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly openness: number;
  };
  readonly rollAngle: number;
  readonly eyesClosed: boolean;
  readonly confidence: number;
  readonly faceContour?: readonly NormalizedPoint[];
  readonly leftEyeContour?: readonly NormalizedPoint[];
  readonly rightEyeContour?: readonly NormalizedPoint[];
  readonly mouthInnerContour?: readonly NormalizedPoint[];
}

export interface MlKitPointLike {
  readonly x: number;
  readonly y: number;
}

export interface MlKitFaceLike {
  readonly bounds: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly landmarks?: {
    readonly LEFT_EYE?: MlKitPointLike;
    readonly RIGHT_EYE?: MlKitPointLike;
    readonly MOUTH_LEFT?: MlKitPointLike;
    readonly MOUTH_RIGHT?: MlKitPointLike;
    readonly MOUTH_BOTTOM?: MlKitPointLike;
  };
  readonly contours?: {
    readonly FACE?: readonly MlKitPointLike[];
    readonly LEFT_EYE?: readonly MlKitPointLike[];
    readonly RIGHT_EYE?: readonly MlKitPointLike[];
    readonly UPPER_LIP_TOP?: readonly MlKitPointLike[];
    readonly UPPER_LIP_BOTTOM?: readonly MlKitPointLike[];
    readonly LOWER_LIP_TOP?: readonly MlKitPointLike[];
    readonly LOWER_LIP_BOTTOM?: readonly MlKitPointLike[];
  };
  readonly leftEyeOpenProbability?: number;
  readonly rightEyeOpenProbability?: number;
  readonly smilingProbability?: number;
  readonly rollAngle: number;
  readonly frameWidth: number;
  readonly frameHeight: number;
}

export interface NormalizeMlKitFaceOptions {
  readonly mirrorX?: boolean;
  readonly rotation?: 0 | 90 | -90 | 180;
}

function clamp01(value: number): number {
  "worklet";
  return Math.min(1, Math.max(0, value));
}

function mapMlKitPoint(
  pt: MlKitPointLike,
  frameW: number,
  frameH: number,
  mirrorX: boolean,
  rotation: 0 | 90 | -90 | 180,
): NormalizedPoint {
  let u = pt.x / frameW;
  let v = pt.y / frameH;
  if (rotation === 90) {
    const tmp = u;
    u = 1 - v;
    v = tmp;
  } else if (rotation === -90) {
    const tmp = u;
    u = v;
    v = 1 - tmp;
  } else if (rotation === 180) {
    u = 1 - u;
    v = 1 - v;
  }
  if (mirrorX) {
    u = 1 - u;
  }
  return { x: clamp01(u), y: clamp01(v) };
}

function centroidOfPoints(
  points: readonly NormalizedPoint[],
): NormalizedPoint | null {
  if (!points.length) return null;
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < points.length; i++) {
    sx += points[i].x;
    sy += points[i].y;
  }
  return { x: sx / points.length, y: sy / points.length };
}

function mapContour(
  raw: readonly MlKitPointLike[] | undefined,
  frameW: number,
  frameH: number,
  mirrorX: boolean,
  rotation: 0 | 90 | -90 | 180,
): NormalizedPoint[] | undefined {
  if (!raw || raw.length < 3) return undefined;
  const mapped: NormalizedPoint[] = new Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    mapped[i] = mapMlKitPoint(raw[i], frameW, frameH, mirrorX, rotation);
  }
  return mapped;
}

export function normalizeMlKitFace(
  face: MlKitFaceLike | null | undefined,
  options: NormalizeMlKitFaceOptions = {},
): DetectedFaceLandmarks | null {
  if (!face || !face.bounds) return null;
  const frameW = face.frameWidth;
  const frameH = face.frameHeight;
  if (
    !Number.isFinite(frameW) ||
    !Number.isFinite(frameH) ||
    frameW <= 0 ||
    frameH <= 0
  ) {
    return null;
  }

  const mirrorX = Boolean(options.mirrorX);
  const rotation = options.rotation ?? 0;

  const corners = [
    mapMlKitPoint(
      { x: face.bounds.x, y: face.bounds.y },
      frameW,
      frameH,
      mirrorX,
      rotation,
    ),
    mapMlKitPoint(
      { x: face.bounds.x + face.bounds.width, y: face.bounds.y },
      frameW,
      frameH,
      mirrorX,
      rotation,
    ),
    mapMlKitPoint(
      { x: face.bounds.x, y: face.bounds.y + face.bounds.height },
      frameW,
      frameH,
      mirrorX,
      rotation,
    ),
    mapMlKitPoint(
      {
        x: face.bounds.x + face.bounds.width,
        y: face.bounds.y + face.bounds.height,
      },
      frameW,
      frameH,
      mirrorX,
      rotation,
    ),
  ];

  const minX = Math.min(corners[0].x, corners[1].x, corners[2].x, corners[3].x);
  const maxX = Math.max(corners[0].x, corners[1].x, corners[2].x, corners[3].x);
  const minY = Math.min(corners[0].y, corners[1].y, corners[2].y, corners[3].y);
  const maxY = Math.max(corners[0].y, corners[1].y, corners[2].y, corners[3].y);
  const faceW = maxX - minX;
  const faceH = maxY - minY;
  if (faceW < 0.04 || faceH < 0.04) return null;

  const faceContour = mapContour(
    face.contours?.FACE,
    frameW,
    frameH,
    mirrorX,
    rotation,
  );
  const rawEyeAContour = mapContour(
    face.contours?.LEFT_EYE,
    frameW,
    frameH,
    mirrorX,
    rotation,
  );
  const rawEyeBContour = mapContour(
    face.contours?.RIGHT_EYE,
    frameW,
    frameH,
    mirrorX,
    rotation,
  );

  const fallbackEyeA = face.landmarks?.LEFT_EYE
    ? mapMlKitPoint(face.landmarks.LEFT_EYE, frameW, frameH, mirrorX, rotation)
    : { x: minX + faceW * 0.31, y: minY + faceH * 0.38 };
  const fallbackEyeB = face.landmarks?.RIGHT_EYE
    ? mapMlKitPoint(face.landmarks.RIGHT_EYE, frameW, frameH, mirrorX, rotation)
    : { x: minX + faceW * 0.69, y: minY + faceH * 0.38 };

  const eyeACenter =
    (rawEyeAContour ? centroidOfPoints(rawEyeAContour) : null) ?? fallbackEyeA;
  const eyeBCenter =
    (rawEyeBContour ? centroidOfPoints(rawEyeBContour) : null) ?? fallbackEyeB;

  // Always order leftEye/rightEye in screen-space (leftEye.x <= rightEye.x)
  // so head tilt and textures never invert when switching front/back or mirroring.
  const aIsLeft = eyeACenter.x <= eyeBCenter.x;
  const leftEye = aIsLeft ? eyeACenter : eyeBCenter;
  const rightEye = aIsLeft ? eyeBCenter : eyeACenter;
  const leftEyeContour = aIsLeft ? rawEyeAContour : rawEyeBContour;
  const rightEyeContour = aIsLeft ? rawEyeBContour : rawEyeAContour;

  const rollAngle =
    Math.atan2(rightEye.y - leftEye.y, Math.max(1e-4, rightEye.x - leftEye.x)) *
    (180 / Math.PI);

  // Extract mouth center, width, inner polygon, and real anatomical openness from lip contours
  const upperLipBottom = mapContour(
    face.contours?.UPPER_LIP_BOTTOM,
    frameW,
    frameH,
    mirrorX,
    rotation,
  );
  const lowerLipTop = mapContour(
    face.contours?.LOWER_LIP_TOP,
    frameW,
    frameH,
    mirrorX,
    rotation,
  );
  const upperLipTop = mapContour(
    face.contours?.UPPER_LIP_TOP,
    frameW,
    frameH,
    mirrorX,
    rotation,
  );
  const lowerLipBottom = mapContour(
    face.contours?.LOWER_LIP_BOTTOM,
    frameW,
    frameH,
    mirrorX,
    rotation,
  );

  let mouthX = minX + faceW * 0.5;
  let mouthY = minY + faceH * 0.74;
  let mouthWidth = faceW * 0.38;
  let openness = 0;
  let mouthInnerContour: NormalizedPoint[] | undefined;

  if (upperLipBottom && lowerLipTop) {
    const upperMid = upperLipBottom[Math.floor(upperLipBottom.length / 2)];
    const lowerMid = lowerLipTop[Math.floor(lowerLipTop.length / 2)];
    mouthX = (upperMid.x + lowerMid.x) * 0.5;
    mouthY = (upperMid.y + lowerMid.y) * 0.5;

    const first = upperLipBottom[0];
    const last = upperLipBottom[upperLipBottom.length - 1];
    mouthWidth = Math.max(
      faceW * 0.22,
      Math.hypot(last.x - first.x, last.y - first.y),
    );
    const lipGap = Math.hypot(lowerMid.x - upperMid.x, lowerMid.y - upperMid.y);
    openness = clamp01((lipGap / Math.max(0.01, faceH * 0.14) - 0.1) * 1.45);
    mouthInnerContour = [...upperLipBottom, ...lowerLipTop];
  } else if (upperLipTop && lowerLipBottom) {
    const up = centroidOfPoints(upperLipTop)!;
    const low = centroidOfPoints(lowerLipBottom)!;
    mouthX = (up.x + low.x) * 0.5;
    mouthY = (up.y + low.y) * 0.5;
  } else if (face.landmarks?.MOUTH_LEFT && face.landmarks?.MOUTH_RIGHT) {
    const ml = mapMlKitPoint(
      face.landmarks.MOUTH_LEFT,
      frameW,
      frameH,
      mirrorX,
      rotation,
    );
    const mr = mapMlKitPoint(
      face.landmarks.MOUTH_RIGHT,
      frameW,
      frameH,
      mirrorX,
      rotation,
    );
    mouthX = (ml.x + mr.x) * 0.5;
    mouthY = (ml.y + mr.y) * 0.5;
    mouthWidth = Math.max(faceW * 0.24, Math.hypot(mr.x - ml.x, mr.y - ml.y));
    if (face.landmarks.MOUTH_BOTTOM) {
      const mb = mapMlKitPoint(
        face.landmarks.MOUTH_BOTTOM,
        frameW,
        frameH,
        mirrorX,
        rotation,
      );
      mouthY = (mouthY + mb.y) * 0.5;
    }
  }

  const leftProb = face.leftEyeOpenProbability;
  const rightProb = face.rightEyeOpenProbability;
  const eyesClosed =
    typeof leftProb === "number" &&
    typeof rightProb === "number" &&
    leftProb >= 0 &&
    rightProb >= 0
      ? (leftProb + rightProb) * 0.5 < 0.26
      : false;

  return {
    bounds: { x: minX, y: minY, width: faceW, height: faceH },
    leftEye,
    rightEye,
    mouth: {
      x: mouthX,
      y: mouthY,
      width: mouthWidth,
      openness,
    },
    rollAngle,
    eyesClosed,
    confidence: 0.96,
    faceContour,
    leftEyeContour,
    rightEyeContour,
    mouthInnerContour,
  };
}

function lerpPoints(
  prev: readonly NormalizedPoint[] | undefined,
  next: readonly NormalizedPoint[] | undefined,
  alpha: number,
): readonly NormalizedPoint[] | undefined {
  "worklet";
  if (!next) return undefined;
  if (!prev || prev.length !== next.length) return next;
  const out: NormalizedPoint[] = new Array(next.length);
  for (let i = 0; i < next.length; i++) {
    out[i] = {
      x: prev[i].x + (next[i].x - prev[i].x) * alpha,
      y: prev[i].y + (next[i].y - prev[i].y) * alpha,
    };
  }
  return out;
}

export function smoothFaceLandmarks(
  prev: DetectedFaceLandmarks | null,
  next: DetectedFaceLandmarks | null,
  alpha: number = 0.42,
): DetectedFaceLandmarks | null {
  "worklet";
  if (!next) return null;
  if (!prev) return next;
  const lerp = (a: number, b: number) => a + (b - a) * alpha;
  return {
    bounds: {
      x: lerp(prev.bounds.x, next.bounds.x),
      y: lerp(prev.bounds.y, next.bounds.y),
      width: lerp(prev.bounds.width, next.bounds.width),
      height: lerp(prev.bounds.height, next.bounds.height),
    },
    leftEye: {
      x: lerp(prev.leftEye.x, next.leftEye.x),
      y: lerp(prev.leftEye.y, next.leftEye.y),
    },
    rightEye: {
      x: lerp(prev.rightEye.x, next.rightEye.x),
      y: lerp(prev.rightEye.y, next.rightEye.y),
    },
    mouth: {
      x: lerp(prev.mouth.x, next.mouth.x),
      y: lerp(prev.mouth.y, next.mouth.y),
      width: lerp(prev.mouth.width, next.mouth.width),
      openness: lerp(prev.mouth.openness, next.mouth.openness),
    },
    rollAngle: lerp(prev.rollAngle, next.rollAngle),
    eyesClosed: next.eyesClosed,
    confidence: lerp(prev.confidence, next.confidence),
    faceContour: lerpPoints(prev.faceContour, next.faceContour, alpha),
    leftEyeContour: lerpPoints(prev.leftEyeContour, next.leftEyeContour, alpha),
    rightEyeContour: lerpPoints(
      prev.rightEyeContour,
      next.rightEyeContour,
      alpha,
    ),
    mouthInnerContour: lerpPoints(
      prev.mouthInnerContour,
      next.mouthInnerContour,
      alpha,
    ),
  };
}

/**
 * Pure-JS fallback reference detector retained solely for deterministic
 * synthetic test fixtures when native ML Kit is unavailable in Node.
 */
export function detectFaceInRgba(
  pixels: Uint8Array,
  rawW: number,
  rawH: number,
  bytesPerRow: number = rawW * 4,
  geo: FrameGeometry | null = null,
): DetectedFaceLandmarks | null {
  "worklet";
  if (!pixels || pixels.length < 16 || rawW <= 0 || rawH <= 0) return null;

  const sampleRgb = (u: number, v: number): [number, number, number] => {
    "worklet";
    let su = u;
    let sv = v;
    if (geo) {
      if (geo.mirrored) su = 1 - su;
      if (geo.rotation === 90) {
        const t = su;
        su = sv;
        sv = 1 - t;
      } else if (geo.rotation === -90) {
        const t = su;
        su = 1 - sv;
        sv = t;
      } else if (geo.rotation === 180) {
        su = 1 - su;
        sv = 1 - sv;
      }
    }
    const px = Math.min(rawW - 1, Math.max(0, Math.floor(su * rawW)));
    const py = Math.min(rawH - 1, Math.max(0, Math.floor(sv * rawH)));
    const off = py * bytesPerRow + px * 4;
    return [pixels[off] ?? 0, pixels[off + 1] ?? 0, pixels[off + 2] ?? 0];
  };

  const gridW = 32;
  const gridH = 40;
  let sumW = 0;
  let sumX = 0;
  let sumY = 0;
  let lumSum = 0;
  let lumSqSum = 0;
  let skinCount = 0;

  for (let gy = 2; gy < gridH - 2; gy++) {
    const v = (gy + 0.5) / gridH;
    for (let gx = 2; gx < gridW - 2; gx++) {
      const u = (gx + 0.5) / gridW;
      const [r, g, b] = sampleRgb(u, v);
      const y = (77 * r + 150 * g + 29 * b) >> 8;
      if (y < 28 || y > 246) continue;
      const cb = 128 + ((-43 * r - 85 * g + 128 * b) >> 8);
      const cr = 128 + ((128 * r - 107 * g - 21 * b) >> 8);
      if (cb >= 77 && cb <= 130 && cr >= 133 && cr <= 176 && cr > cb + 8) {
        const w = Math.max(
          0.2,
          1 - (Math.abs(cr - 152) + Math.abs(cb - 104)) / 72,
        );
        sumW += w;
        sumX += u * w;
        sumY += v * w;
        lumSum += y;
        lumSqSum += y * y;
        skinCount++;
      }
    }
  }

  const coverage = skinCount / ((gridW - 4) * (gridH - 4));
  if (skinCount < 18) return null;
  const meanLum = lumSum / skinCount;
  const lumStd = Math.sqrt(
    Math.max(0, lumSqSum / skinCount - meanLum * meanLum),
  );
  if (coverage > 0.72 && lumStd < 12) return null;

  const cx = sumX / sumW;
  const cy = sumY / sumW;
  let varX = 0;
  let varY = 0;
  for (let gy = 2; gy < gridH - 2; gy++) {
    const v = (gy + 0.5) / gridH;
    for (let gx = 2; gx < gridW - 2; gx++) {
      const u = (gx + 0.5) / gridW;
      const [r, g, b] = sampleRgb(u, v);
      const y = (77 * r + 150 * g + 29 * b) >> 8;
      if (y < 28 || y > 246) continue;
      const cb = 128 + ((-43 * r - 85 * g + 128 * b) >> 8);
      const cr = 128 + ((128 * r - 107 * g - 21 * b) >> 8);
      if (cb >= 77 && cb <= 130 && cr >= 133 && cr <= 176 && cr > cb + 8) {
        const w = Math.max(
          0.2,
          1 - (Math.abs(cr - 152) + Math.abs(cb - 104)) / 72,
        );
        varX += (u - cx) * (u - cx) * w;
        varY += (v - cy) * (v - cy) * w;
      }
    }
  }

  const faceW = Math.min(0.66, Math.max(0.2, Math.sqrt(varX / sumW) * 3.55));
  const faceH = Math.min(
    0.76,
    Math.max(0.24, Math.max(Math.sqrt(varY / sumW) * 3.65, faceW * 1.24)),
  );
  const boxX = clamp01(cx - faceW * 0.5);
  const boxY = clamp01(cy - faceH * 0.52);

  return {
    bounds: { x: boxX, y: boxY, width: faceW, height: faceH },
    leftEye: { x: boxX + faceW * 0.31, y: boxY + faceH * 0.38 },
    rightEye: { x: boxX + faceW * 0.69, y: boxY + faceH * 0.38 },
    mouth: {
      x: boxX + faceW * 0.5,
      y: boxY + faceH * 0.74,
      width: faceW * 0.38,
      openness: 0.45,
    },
    rollAngle: 0,
    eyesClosed: false,
    confidence: 0.75,
  };
}
