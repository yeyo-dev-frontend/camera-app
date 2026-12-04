import type {
  DetectedFaceLandmarks,
  DetectedFaceMouth,
  MlKitFaceLike,
  MlKitPointLike,
  NormalizedBox,
  NormalizedPoint,
  NormalizeMlKitFaceOptions,
} from "../../types/faceDetection";

type FaceRotation = 0 | 90 | -90 | 180;

interface FrameProjection {
  readonly frameW: number;
  readonly frameH: number;
  readonly mirrorX: boolean;
  readonly rotation: FaceRotation;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function isFinitePoint(
  point: MlKitPointLike | undefined,
): point is MlKitPointLike {
  return Boolean(point && Number.isFinite(point.x) && Number.isFinite(point.y));
}

function projectedAspect(proj: FrameProjection): number {
  return Math.abs(proj.rotation) === 90
    ? proj.frameH / proj.frameW
    : proj.frameW / proj.frameH;
}

function mapMlKitPoint(
  pt: MlKitPointLike,
  proj: FrameProjection,
): NormalizedPoint {
  let u = pt.x / proj.frameW;
  let v = pt.y / proj.frameH;
  if (proj.rotation === 90) {
    const tmp = u;
    u = 1 - v;
    v = tmp;
  } else if (proj.rotation === -90) {
    const tmp = u;
    u = v;
    v = 1 - tmp;
  } else if (proj.rotation === 180) {
    u = 1 - u;
    v = 1 - v;
  }
  if (proj.mirrorX) {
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
  proj: FrameProjection,
): NormalizedPoint[] | undefined {
  if (!raw || raw.length < 3 || !raw.every(isFinitePoint)) return undefined;
  const mapped: NormalizedPoint[] = new Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    mapped[i] = mapMlKitPoint(raw[i], proj);
  }
  return mapped;
}

function computeNormalizedBounds(
  bounds: MlKitFaceLike["bounds"],
  proj: FrameProjection,
): NormalizedBox | null {
  if (
    ![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite) ||
    bounds.width <= 0 ||
    bounds.height <= 0
  )
    return null;
  const corners = [
    mapMlKitPoint({ x: bounds.x, y: bounds.y }, proj),
    mapMlKitPoint({ x: bounds.x + bounds.width, y: bounds.y }, proj),
    mapMlKitPoint({ x: bounds.x, y: bounds.y + bounds.height }, proj),
    mapMlKitPoint(
      { x: bounds.x + bounds.width, y: bounds.y + bounds.height },
      proj,
    ),
  ];

  const minX = Math.min(corners[0].x, corners[1].x, corners[2].x, corners[3].x);
  const maxX = Math.max(corners[0].x, corners[1].x, corners[2].x, corners[3].x);
  const minY = Math.min(corners[0].y, corners[1].y, corners[2].y, corners[3].y);
  const maxY = Math.max(corners[0].y, corners[1].y, corners[2].y, corners[3].y);
  const width = maxX - minX;
  const height = maxY - minY;
  if (width < 0.04 || height < 0.04) return null;
  return { x: minX, y: minY, width, height };
}

function extractScreenOrderedEyes(
  face: MlKitFaceLike,
  bounds: NormalizedBox,
  proj: FrameProjection,
) {
  const rawEyeAContour = mapContour(face.contours?.LEFT_EYE, proj);
  const rawEyeBContour = mapContour(face.contours?.RIGHT_EYE, proj);

  const fallbackEyeA = isFinitePoint(face.landmarks?.LEFT_EYE)
    ? mapMlKitPoint(face.landmarks.LEFT_EYE, proj)
    : { x: bounds.x + bounds.width * 0.31, y: bounds.y + bounds.height * 0.38 };
  const fallbackEyeB = isFinitePoint(face.landmarks?.RIGHT_EYE)
    ? mapMlKitPoint(face.landmarks.RIGHT_EYE, proj)
    : { x: bounds.x + bounds.width * 0.69, y: bounds.y + bounds.height * 0.38 };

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
    Math.atan2(
      rightEye.y - leftEye.y,
      Math.max(1e-4, (rightEye.x - leftEye.x) * projectedAspect(proj)),
    ) *
    (180 / Math.PI);

  return { leftEye, rightEye, leftEyeContour, rightEyeContour, rollAngle };
}

function extractMouthGeometry(
  face: MlKitFaceLike,
  bounds: NormalizedBox,
  proj: FrameProjection,
): {
  readonly mouth: DetectedFaceMouth;
  readonly mouthInnerContour?: NormalizedPoint[];
} {
  const upperLipBottom = mapContour(face.contours?.UPPER_LIP_BOTTOM, proj);
  const lowerLipTop = mapContour(face.contours?.LOWER_LIP_TOP, proj);
  const upperLipTop = mapContour(face.contours?.UPPER_LIP_TOP, proj);
  const lowerLipBottom = mapContour(face.contours?.LOWER_LIP_BOTTOM, proj);
  const aspect = projectedAspect(proj);

  let x = bounds.x + bounds.width * 0.5;
  let y = bounds.y + bounds.height * 0.74;
  let width = bounds.width * 0.38;
  let openness = 0;
  let mouthInnerContour: NormalizedPoint[] | undefined;

  if (upperLipBottom && lowerLipTop) {
    const upperMid = upperLipBottom[Math.floor(upperLipBottom.length / 2)];
    const lowerMid = lowerLipTop[Math.floor(lowerLipTop.length / 2)];
    x = (upperMid.x + lowerMid.x) * 0.5;
    y = (upperMid.y + lowerMid.y) * 0.5;

    const first = upperLipBottom[0];
    const last = upperLipBottom[upperLipBottom.length - 1];
    width = Math.max(
      bounds.width * 0.22,
      Math.hypot(last.x - first.x, (last.y - first.y) / aspect),
    );
    const lipGap = Math.hypot(
      (lowerMid.x - upperMid.x) * aspect,
      lowerMid.y - upperMid.y,
    );
    openness = clamp01(
      (lipGap / Math.max(0.01, bounds.height * 0.14) - 0.1) * 1.45,
    );
    mouthInnerContour = [...upperLipBottom, ...lowerLipTop];
  } else if (upperLipTop && lowerLipBottom) {
    const up = centroidOfPoints(upperLipTop)!;
    const low = centroidOfPoints(lowerLipBottom)!;
    x = (up.x + low.x) * 0.5;
    y = (up.y + low.y) * 0.5;
  } else if (
    isFinitePoint(face.landmarks?.MOUTH_LEFT) &&
    isFinitePoint(face.landmarks?.MOUTH_RIGHT)
  ) {
    const ml = mapMlKitPoint(face.landmarks.MOUTH_LEFT, proj);
    const mr = mapMlKitPoint(face.landmarks.MOUTH_RIGHT, proj);
    x = (ml.x + mr.x) * 0.5;
    y = (ml.y + mr.y) * 0.5;
    width = Math.max(
      bounds.width * 0.24,
      Math.hypot(mr.x - ml.x, (mr.y - ml.y) / aspect),
    );
    if (isFinitePoint(face.landmarks.MOUTH_BOTTOM)) {
      const mb = mapMlKitPoint(face.landmarks.MOUTH_BOTTOM, proj);
      y = (y + mb.y) * 0.5;
    }
  }

  return { mouth: { x, y, width, openness }, mouthInnerContour };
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

  const proj: FrameProjection = {
    frameW,
    frameH,
    mirrorX: Boolean(options.mirrorX),
    rotation: options.rotation ?? 0,
  };

  const bounds = computeNormalizedBounds(face.bounds, proj);
  if (!bounds) return null;

  const faceContour = mapContour(face.contours?.FACE, proj);
  const { leftEye, rightEye, leftEyeContour, rightEyeContour, rollAngle } =
    extractScreenOrderedEyes(face, bounds, proj);
  const { mouth, mouthInnerContour } = extractMouthGeometry(face, bounds, proj);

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
    bounds,
    leftEye,
    rightEye,
    mouth,
    rollAngle,
    eyesClosed,
    confidence: 0.96,
    faceContour,
    leftEyeContour,
    rightEyeContour,
    mouthInnerContour,
  };
}
