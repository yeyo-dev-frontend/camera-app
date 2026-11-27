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
