import type { DetectedFaceLandmarks } from "../../types/faceDetection";
import type { FrameGeometry } from "../../types/filters";

function clamp01(value: number): number {
  "worklet";
  return Math.min(1, Math.max(0, value));
}

function sampleSkinWeight(
  r: number,
  g: number,
  b: number,
): { readonly y: number; readonly weight: number } | null {
  "worklet";
  const y = (77 * r + 150 * g + 29 * b) >> 8;
  if (y < 28 || y > 246) return null;
  const cb = 128 + ((-43 * r - 85 * g + 128 * b) >> 8);
  const cr = 128 + ((128 * r - 107 * g - 21 * b) >> 8);
  if (cb < 77 || cb > 130 || cr < 133 || cr > 176 || cr <= cb + 8) {
    return null;
  }
  const weight = Math.max(
    0.2,
    1 - (Math.abs(cr - 152) + Math.abs(cb - 104)) / 72,
  );
  return { y, weight };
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
      const skin = sampleSkinWeight(r, g, b);
      if (!skin) continue;
      sumW += skin.weight;
      sumX += u * skin.weight;
      sumY += v * skin.weight;
      lumSum += skin.y;
      lumSqSum += skin.y * skin.y;
      skinCount++;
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
      const skin = sampleSkinWeight(r, g, b);
      if (!skin) continue;
      varX += (u - cx) * (u - cx) * skin.weight;
      varY += (v - cy) * (v - cy) * skin.weight;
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
