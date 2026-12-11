import type {
  DetectedFaceLandmarks,
  NormalizedPoint,
} from "../../types/faceDetection";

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

export function resolveAdaptiveFaceAlpha(
  prev: DetectedFaceLandmarks | null,
  next: DetectedFaceLandmarks,
): number {
  "worklet";
  if (!prev) return 0.48;
  const delta =
    Math.abs(next.bounds.x - prev.bounds.x) +
    Math.abs(next.bounds.y - prev.bounds.y) +
    Math.abs(next.bounds.width - prev.bounds.width);
  if (delta < 0.02) return 0.3;
  if (delta > 0.1) return 0.68;
  return 0.48;
}

/**
 * Blend factor for one new detection. Detections arrive at ~10-20 Hz, so
 * each one should move the mask further than a per-frame blend would:
 * gentle when the face is still (kills jitter), near-instant when it moves.
 */
export function resolveDetectionAlpha(
  prev: DetectedFaceLandmarks | null,
  next: DetectedFaceLandmarks,
): number {
  "worklet";
  if (!prev) return 1;
  const delta =
    Math.abs(next.bounds.x - prev.bounds.x) +
    Math.abs(next.bounds.y - prev.bounds.y) +
    Math.abs(next.bounds.width - prev.bounds.width);
  if (delta < 0.012) return 0.45;
  if (delta > 0.08) return 0.9;
  return 0.45 + ((delta - 0.012) / (0.08 - 0.012)) * 0.45;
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
 * Face motion in normalized units per millisecond: centre velocity and
 * relative size change. Used to extrapolate the mask between ML Kit
 * detections so it stays glued to the face instead of trailing behind.
 */
export interface FaceMotion {
  readonly vx: number;
  readonly vy: number;
  readonly vs: number;
}

export const STILL_FACE_MOTION: FaceMotion = { vx: 0, vy: 0, vs: 0 };

const MAX_CENTER_SPEED = 0.004; // normalized units per ms (~a full frame in 250 ms)
const MAX_SCALE_SPEED = 0.002; // relative size change per ms
const MAX_EXTRAPOLATION_MS = 110;

function clampAbs(value: number, limit: number): number {
  "worklet";
  return Math.max(-limit, Math.min(limit, value));
}

function faceCenterOf(face: DetectedFaceLandmarks): NormalizedPoint {
  "worklet";
  return {
    x: face.bounds.x + face.bounds.width / 2,
    y: face.bounds.y + face.bounds.height / 2,
  };
}

/** Velocity between two filtered detections, low-passed against the last one. */
export function estimateFaceMotion(
  prev: DetectedFaceLandmarks | null,
  next: DetectedFaceLandmarks,
  dtMs: number,
  prevMotion: FaceMotion,
): FaceMotion {
  "worklet";
  if (!prev || dtMs <= 0 || dtMs > 400) return STILL_FACE_MOTION;
  const a = faceCenterOf(prev);
  const b = faceCenterOf(next);
  const vx = clampAbs((b.x - a.x) / dtMs, MAX_CENTER_SPEED);
  const vy = clampAbs((b.y - a.y) / dtMs, MAX_CENTER_SPEED);
  const vs = clampAbs(
    (next.bounds.width / Math.max(1e-4, prev.bounds.width) - 1) / dtMs,
    MAX_SCALE_SPEED,
  );
  return {
    vx: prevMotion.vx * 0.4 + vx * 0.6,
    vy: prevMotion.vy * 0.4 + vy * 0.6,
    vs: prevMotion.vs * 0.4 + vs * 0.6,
  };
}

function mapPoints(
  points: readonly NormalizedPoint[] | undefined,
  map: (p: NormalizedPoint) => NormalizedPoint,
): readonly NormalizedPoint[] | undefined {
  "worklet";
  if (!points) return undefined;
  const out: NormalizedPoint[] = new Array(points.length);
  for (let i = 0; i < points.length; i++) out[i] = map(points[i]);
  return out;
}

/**
 * Moves every landmark forward by `aheadMs` along the estimated motion
 * (translation + scale around the face centre). Capped so a wrong guess
 * can never fling the mask far from the face.
 */
export function extrapolateFace(
  face: DetectedFaceLandmarks,
  motion: FaceMotion,
  aheadMs: number,
): DetectedFaceLandmarks {
  "worklet";
  const t = Math.max(0, Math.min(MAX_EXTRAPOLATION_MS, aheadMs));
  if (t === 0 || (motion.vx === 0 && motion.vy === 0 && motion.vs === 0)) {
    return face;
  }
  const c = faceCenterOf(face);
  const dx = motion.vx * t;
  const dy = motion.vy * t;
  const s = 1 + motion.vs * t;
  const map = (p: NormalizedPoint): NormalizedPoint => {
    "worklet";
    return { x: c.x + (p.x - c.x) * s + dx, y: c.y + (p.y - c.y) * s + dy };
  };
  const topLeft = map({ x: face.bounds.x, y: face.bounds.y });
  const mouthCenter = map(face.mouth);
  return {
    ...face,
    bounds: {
      x: topLeft.x,
      y: topLeft.y,
      width: face.bounds.width * s,
      height: face.bounds.height * s,
    },
    leftEye: map(face.leftEye),
    rightEye: map(face.rightEye),
    mouth: {
      ...face.mouth,
      x: mouthCenter.x,
      y: mouthCenter.y,
      width: face.mouth.width * s,
    },
    faceContour: mapPoints(face.faceContour, map),
    leftEyeContour: mapPoints(face.leftEyeContour, map),
    rightEyeContour: mapPoints(face.rightEyeContour, map),
    mouthInnerContour: mapPoints(face.mouthInnerContour, map),
  };
}
