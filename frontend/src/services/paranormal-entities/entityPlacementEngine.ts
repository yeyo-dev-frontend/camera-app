import type { DetectedFaceLandmarks } from "../../types/faceDetection";
import type {
  EntityAnchorSide,
  ParanormalEntityId,
  ParanormalEntityPlacement,
  SceneLuminanceMap,
  ShotFraming,
} from "../../types/paranormalEntity";

export interface PickEntityPlacementParams {
  readonly width: number;
  readonly height: number;
  readonly face?: DetectedFaceLandmarks | null;
  readonly luminance: SceneLuminanceMap;
  readonly seed: number;
  readonly filterId: string;
}

const ENTITY_ASPECTS: Record<ParanormalEntityId, number> = {
  watcher_shoulder: 0.75,
  doorway_lurker: 0.75,
  passing_wraith: 0.75,
  tall_shadow_man: 0.56,
  ceiling_crawler: 1.0,
  reaching_hands: 1.0,
  bloody_handprint: 0.52,
};

const FRAMING_POOLS: Record<ShotFraming, readonly ParanormalEntityId[]> = {
  selfie: [
    "watcher_shoulder",
    "doorway_lurker",
    "reaching_hands",
    "ceiling_crawler",
    "bloody_handprint",
  ],
  portrait: [
    "tall_shadow_man",
    "passing_wraith",
    "watcher_shoulder",
    "doorway_lurker",
    "reaching_hands",
  ],
  panoramic: [
    "tall_shadow_man",
    "passing_wraith",
    "doorway_lurker",
    "watcher_shoulder",
  ],
  scene: [
    "tall_shadow_man",
    "passing_wraith",
    "doorway_lurker",
    "ceiling_crawler",
    "reaching_hands",
    "bloody_handprint",
  ],
};

function safeClamp(value: number, boundA: number, boundB: number): number {
  const lo = Math.min(boundA, boundB);
  const hi = Math.max(boundA, boundB);
  return Math.min(hi, Math.max(lo, value));
}

function seededFraction(seed: number, salt: number): number {
  const mixed = Math.imul((seed ^ salt) >>> 0, 2654435761) >>> 0;
  return (mixed % 10000) / 10000;
}

export function classifyShotFraming(
  width: number,
  height: number,
  face?: DetectedFaceLandmarks | null,
): ShotFraming {
  if (face) {
    if (face.bounds.width >= 0.24 || face.bounds.height >= 0.28) {
      return "selfie";
    }
    return "portrait";
  }
  if (width / Math.max(1, height) >= 1.15) {
    return "panoramic";
  }
  return "scene";
}

function choosePreferredSide(
  face: DetectedFaceLandmarks | null | undefined,
  luminance: SceneLuminanceMap,
  seed: number,
): "left" | "right" {
  if (face) {
    const leftSpace = face.bounds.x;
    const rightSpace = Math.max(0, 1 - (face.bounds.x + face.bounds.width));
    const leftScore = leftSpace * 1.55 + luminance.leftDarkness * 0.4;
    const rightScore = rightSpace * 1.55 + luminance.rightDarkness * 0.4;
    if (Math.abs(leftScore - rightScore) > 0.06) {
      return leftScore >= rightScore ? "left" : "right";
    }
  }
  const darkDiff = luminance.leftDarkness - luminance.rightDarkness;
  if (Math.abs(darkDiff) > 0.06) {
    return darkDiff >= 0 ? "left" : "right";
  }
  return seededFraction(seed, 19) < 0.5 ? "left" : "right";
}

function resolveEligibleEntityId(
  candidate: ParanormalEntityId,
  face: DetectedFaceLandmarks | null | undefined,
  seed: number,
): ParanormalEntityId {
  if (!face) return candidate;
  const leftClear = face.bounds.x;
  const rightClear = Math.max(0, 1 - (face.bounds.x + face.bounds.width));
  const maxSideClear = Math.max(leftClear, rightClear);

  // If the subject's hair/head fills the top of the frame without open corner space,
  // remap ceiling_crawler to a side-peeking presence so it never hides in dark hair.
  if (
    candidate === "ceiling_crawler" &&
    face.bounds.y < 0.25 &&
    maxSideClear < 0.34
  ) {
    const sideFallbacks: readonly ParanormalEntityId[] = [
      "watcher_shoulder",
      "doorway_lurker",
      "reaching_hands",
    ];
    return sideFallbacks[Math.abs(Math.floor(seed / 5)) % sideFallbacks.length];
  }

  // Ultra-tight macro close-up (face spans >66% of frame width): prefer edge-peeking entities.
  if (candidate === "watcher_shoulder" && maxSideClear < 0.16) {
    return seededFraction(seed, 41) < 0.5 ? "doorway_lurker" : "reaching_hands";
  }

  return candidate;
}

function computeAdaptiveOpacity(
  luminance: SceneLuminanceMap,
  filterId: string,
  entityId: ParanormalEntityId,
): number {
  const b = safeClamp(luminance.overallBrightness, 0.02, 0.98);
  const isOriginal = filterId === "original";
  const base = isOriginal ? 0.58 : 0.66;
  // Boost contrast both in very dark rooms and against bright sunlit walls.
  const extremeBoost =
    b < 0.28 ? (0.28 - b) * 0.45 : b > 0.68 ? (b - 0.68) * 0.38 : 0.04;
  const handBoost = entityId === "bloody_handprint" ? 0.06 : 0;
  return Number(
    safeClamp(base + extremeBoost + handBoost, 0.56, 0.84).toFixed(2),
  );
}

function computeAmbientMistOpacity(
  luminance: SceneLuminanceMap,
  entityId: ParanormalEntityId,
): number {
  if (entityId === "bloody_handprint") return 0;
  const b = safeClamp(luminance.overallBrightness, 0, 1);
  if (b >= 0.3) return 0;
  return Number(safeClamp((0.3 - b) * 0.85, 0.05, 0.24).toFixed(2));
}

export function pickParanormalEntityPlacement({
  width,
  height,
  face = null,
  luminance,
  seed,
  filterId,
}: PickEntityPlacementParams): ParanormalEntityPlacement {
  const safeW = Math.max(64, width);
  const safeH = Math.max(64, height);
  const shotFraming = classifyShotFraming(safeW, safeH, face);
  const pool = FRAMING_POOLS[shotFraming];
  const rawCandidate = pool[Math.abs(Math.floor(seed)) % pool.length];
  const entityId = resolveEligibleEntityId(rawCandidate, face, seed);
  const aspect = ENTITY_ASPECTS[entityId];
  const preferredSide = choosePreferredSide(face, luminance, seed);
  const jitter = seededFraction(seed, 73);
  const opacity = computeAdaptiveOpacity(luminance, filterId, entityId);
  const ambientMistOpacity = computeAmbientMistOpacity(luminance, entityId);
  const minDim = Math.min(safeW, safeH);

  if (entityId === "ceiling_crawler") {
    const rawW = safeClamp(
      minDim * (0.4 + jitter * 0.08),
      minDim * 0.3,
      safeW * 0.48,
    );
    const entityH = Math.round(
      Math.min(safeH * 0.54, Math.max(1, rawW / aspect)),
    );
    const entityW = Math.min(safeW, Math.round(entityH * aspect));
    let x: number;
    if (face && face.bounds.y < 0.34) {
      const faceLeft = face.bounds.x * safeW;
      const faceRight = (face.bounds.x + face.bounds.width) * safeW;
      x =
        preferredSide === "left"
          ? safeClamp(0, 0, Math.max(0, faceLeft - entityW * 0.85))
          : safeClamp(
              safeW - entityW,
              Math.min(safeW - entityW, faceRight - entityW * 0.15),
              safeW - entityW,
            );
    } else {
      x =
        preferredSide === "left"
          ? safeW * (0.05 + jitter * 0.12)
          : safeW - entityW - safeW * (0.05 + jitter * 0.12);
    }
    return {
      entityId,
      shotFraming,
      side: "top",
      x: Math.round(safeClamp(x, 0, Math.max(0, safeW - entityW))),
      y: 0,
      width: entityW,
      height: entityH,
      flipX: preferredSide === "left",
      rotationDeg: 0,
      opacity,
      blurSigma: 1.9,
      ambientMistOpacity,
    };
  }

  if (entityId === "doorway_lurker" || entityId === "reaching_hands") {
    const scaleFactor =
      shotFraming === "selfie"
        ? 0.34 + jitter * 0.07
        : shotFraming === "panoramic"
          ? 0.27 + jitter * 0.06
          : 0.33 + jitter * 0.07;
    const maxAllowedW =
      face && shotFraming === "selfie"
        ? Math.max(
            safeW * 0.24,
            Math.max(face.bounds.x, 1 - (face.bounds.x + face.bounds.width)) *
              safeW *
              1.35,
          )
        : safeW * 0.48;
    const rawW = safeClamp(
      minDim * scaleFactor,
      minDim * 0.24,
      Math.min(safeW * 0.48, maxAllowedW),
    );
    const entityH = Math.round(
      Math.min(safeH * 0.72, Math.max(1, rawW / aspect)),
    );
    const entityW = Math.min(safeW, Math.round(entityH * aspect));
    const maxY = Math.max(0, safeH - entityH);
    const anchorY = face
      ? safeClamp(
          (face.bounds.y + face.bounds.height * 0.16) * safeH,
          Math.min(safeH * 0.1, maxY),
          maxY,
        )
      : safeClamp(
          safeH * (0.18 + jitter * 0.24),
          Math.min(safeH * 0.08, maxY),
          maxY,
        );
    const onLeft = preferredSide === "left";
    return {
      entityId,
      shotFraming,
      side: preferredSide,
      x: onLeft ? 0 : Math.max(0, safeW - entityW),
      y: Math.round(anchorY),
      width: entityW,
      height: entityH,
      flipX: onLeft,
      rotationDeg: 0,
      opacity,
      blurSigma: shotFraming === "selfie" ? 2.2 : 1.8,
      ambientMistOpacity,
    };
  }

  if (entityId === "bloody_handprint") {
    const rawW = safeClamp(
      minDim * (0.28 + jitter * 0.07),
      minDim * 0.22,
      safeW * 0.4,
    );
    const entityH = Math.round(
      Math.min(safeH * 0.58, Math.max(1, rawW / aspect)),
    );
    const entityW = Math.min(safeW, Math.round(entityH * aspect));
    const maxY = Math.max(0, safeH - entityH);
    const onLeft = preferredSide === "left";
    const x = onLeft
      ? safeW * (0.03 + jitter * 0.05)
      : safeW - entityW - safeW * (0.03 + jitter * 0.05);
    const y = face
      ? safeClamp(
          (face.bounds.y + face.bounds.height * 0.22) * safeH,
          Math.min(safeH * 0.12, maxY),
          maxY,
        )
      : safeClamp(
          safeH * (0.2 + jitter * 0.22),
          Math.min(safeH * 0.1, maxY),
          maxY,
        );
    return {
      entityId,
      shotFraming,
      side: preferredSide,
      x: Math.round(safeClamp(x, 0, Math.max(0, safeW - entityW))),
      y: Math.round(safeClamp(y, 0, maxY)),
      width: entityW,
      height: entityH,
      flipX: onLeft,
      rotationDeg: onLeft ? 6 : -6,
      opacity,
      blurSigma: 0.9,
      ambientMistOpacity: 0,
    };
  }

  // Standing / peering silhouettes: watcher_shoulder, passing_wraith, tall_shadow_man
  if (face && shotFraming === "selfie") {
    const rawH = safeClamp(
      face.bounds.height * safeH * 1.18,
      safeH * 0.28,
      safeH * 0.46,
    );
    const entityH = Math.min(safeH, Math.round(rawH));
    const entityW = Math.min(safeW, Math.round(entityH * aspect));
    const faceLeft = face.bounds.x * safeW;
    const faceRight = (face.bounds.x + face.bounds.width) * safeW;
    const maxX = Math.max(0, safeW - entityW);
    const maxY = Math.max(0, safeH - entityH);
    const x =
      preferredSide === "left"
        ? safeClamp(
            faceLeft - entityW * 0.86,
            0,
            Math.max(0, faceLeft - entityW * 0.62),
          )
        : safeClamp(
            faceRight - entityW * 0.14,
            Math.min(maxX, faceRight - entityW * 0.38),
            maxX,
          );
    const y = safeClamp(
      face.bounds.y * safeH + face.bounds.height * safeH * 0.06,
      Math.min(safeH * 0.08, maxY),
      maxY,
    );
    return {
      entityId,
      shotFraming,
      side: preferredSide,
      x: Math.round(safeClamp(x, 0, maxX)),
      y: Math.round(safeClamp(y, 0, maxY)),
      width: entityW,
      height: entityH,
      flipX: preferredSide === "right",
      rotationDeg: preferredSide === "left" ? 2 : -2,
      opacity,
      blurSigma: 2.4,
      ambientMistOpacity,
    };
  }

  if (face && shotFraming === "portrait") {
    const rawH = safeClamp(
      face.bounds.height * safeH * 3.5,
      safeH * 0.34,
      safeH * 0.6,
    );
    const entityH = Math.min(safeH, Math.round(rawH));
    const entityW = Math.min(safeW, Math.round(entityH * aspect));
    const maxX = Math.max(0, safeW - entityW);
    const maxY = Math.max(0, safeH - entityH);
    const faceCenterX = (face.bounds.x + face.bounds.width * 0.5) * safeW;
    const bodyHalfW = face.bounds.width * safeW * 1.3;
    const x =
      preferredSide === "left"
        ? safeClamp(
            faceCenterX - bodyHalfW - entityW * 0.85,
            safeW * 0.02,
            Math.max(safeW * 0.02, faceCenterX - bodyHalfW - entityW * 0.45),
          )
        : safeClamp(
            faceCenterX + bodyHalfW - entityW * 0.15,
            Math.min(maxX, faceCenterX + bodyHalfW - entityW * 0.55),
            Math.max(0, maxX - safeW * 0.02),
          );
    const y = safeClamp(
      face.bounds.y * safeH - entityH * 0.06,
      Math.min(safeH * 0.12, maxY),
      maxY,
    );
    return {
      entityId,
      shotFraming,
      side: preferredSide,
      x: Math.round(safeClamp(x, 0, maxX)),
      y: Math.round(safeClamp(y, 0, maxY)),
      width: entityW,
      height: entityH,
      flipX: preferredSide === "right",
      rotationDeg: 0,
      opacity,
      blurSigma: 2.6,
      ambientMistOpacity,
    };
  }

  const rawH =
    shotFraming === "panoramic"
      ? safeH * (0.38 + jitter * 0.14)
      : safeH * (0.4 + jitter * 0.16);
  const entityH = Math.min(safeH, Math.round(rawH));
  const entityW = Math.min(safeW, Math.round(entityH * aspect));
  const maxX = Math.max(0, safeW - entityW);
  const maxY = Math.max(0, safeH - entityH);
  const side: EntityAnchorSide =
    luminance.darkestX < 0.38
      ? "left"
      : luminance.darkestX > 0.62
        ? "right"
        : "background";
  const x = safeClamp(
    luminance.darkestX * safeW - entityW * 0.5,
    safeW * 0.04,
    Math.max(safeW * 0.04, maxX - safeW * 0.04),
  );
  const y = safeClamp(
    luminance.darkestY * safeH - entityH * 0.32,
    safeH * 0.12,
    Math.max(safeH * 0.12, maxY - safeH * 0.04),
  );
  return {
    entityId,
    shotFraming,
    side,
    x: Math.round(safeClamp(x, 0, maxX)),
    y: Math.round(safeClamp(y, 0, maxY)),
    width: entityW,
    height: entityH,
    flipX: side === "right",
    rotationDeg: 0,
    opacity,
    blurSigma: shotFraming === "panoramic" ? 2.5 : 2.2,
    ambientMistOpacity,
  };
}
