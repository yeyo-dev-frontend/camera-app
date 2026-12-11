import {
  FilterMode,
  MipmapMode,
  Skia,
  type SkImage,
  type SkPaint,
  type SkRect,
  type SkSurface,
} from "@shopify/react-native-skia";

import type { SceneLuminanceMap } from "../../types/paranormalEntity";

const GRID = 16;

export const DEFAULT_SCENE_LUMINANCE: SceneLuminanceMap = {
  leftDarkness: 0.55,
  rightDarkness: 0.5,
  topDarkness: 0.52,
  overallBrightness: 0.45,
  darkestX: 0.22,
  darkestY: 0.42,
};

/**
 * Downscales the photo into a 16x16 grid to locate the darkest regions
 * in under 3ms without retaining large native buffers.
 */
export function analyzeSceneLuminance(
  skImage: SkImage,
  flipHorizontal: boolean = false,
): SceneLuminanceMap {
  let surface: SkSurface | null = null;
  let srcRect: SkRect | null = null;
  let dstRect: SkRect | null = null;
  let paint: SkPaint | null = null;
  let snap: SkImage | null = null;

  try {
    surface = Skia.Surface.Make(GRID, GRID);
    if (!surface) return DEFAULT_SCENE_LUMINANCE;
    const canvas = surface.getCanvas();
    srcRect = Skia.XYWHRect(0, 0, skImage.width(), skImage.height());
    dstRect = Skia.XYWHRect(0, 0, GRID, GRID);
    paint = Skia.Paint();

    if (flipHorizontal) {
      canvas.save();
      canvas.translate(GRID, 0);
      canvas.scale(-1, 1);
      canvas.drawImageRectOptions(
        skImage,
        srcRect,
        dstRect,
        FilterMode.Linear,
        MipmapMode.None,
        paint,
      );
      canvas.restore();
    } else {
      canvas.drawImageRectOptions(
        skImage,
        srcRect,
        dstRect,
        FilterMode.Linear,
        MipmapMode.None,
        paint,
      );
    }

    snap = surface.makeImageSnapshot();
    const pixels = snap.readPixels();
    if (!pixels || pixels.length < GRID * GRID * 4) {
      return DEFAULT_SCENE_LUMINANCE;
    }

    let leftLum = 0;
    let leftCount = 0;
    let rightLum = 0;
    let rightCount = 0;
    let topLum = 0;
    let topCount = 0;
    let totalLum = 0;
    let darkestScore = Number.POSITIVE_INFINITY;
    let darkestX = 0.22;
    let darkestY = 0.42;

    for (let y = 0; y < GRID; y += 1) {
      for (let x = 0; x < GRID; x += 1) {
        const off = (y * GRID + x) * 4;
        const lum =
          (0.299 * pixels[off] +
            0.587 * pixels[off + 1] +
            0.114 * pixels[off + 2]) /
          255;
        totalLum += lum;
        if (x < 6) {
          leftLum += lum;
          leftCount += 1;
        } else if (x >= 10) {
          rightLum += lum;
          rightCount += 1;
        }
        if (y < 5) {
          topLum += lum;
          topCount += 1;
        }
        // Prefer eerie outer thirds / mid-background rather than dead center
        const edgeBias = x >= 5 && x <= 10 ? 0.12 : 0;
        const score = lum + edgeBias;
        if (y >= 2 && y <= 13 && score < darkestScore) {
          darkestScore = score;
          darkestX = (x + 0.5) / GRID;
          darkestY = (y + 0.5) / GRID;
        }
      }
    }

    const overallBrightness = totalLum / (GRID * GRID);
    return {
      leftDarkness: 1 - leftLum / Math.max(1, leftCount),
      rightDarkness: 1 - rightLum / Math.max(1, rightCount),
      topDarkness: 1 - topLum / Math.max(1, topCount),
      overallBrightness,
      darkestX,
      darkestY,
    };
  } catch {
    return DEFAULT_SCENE_LUMINANCE;
  } finally {
    [snap, paint, dstRect, srcRect, surface].forEach((r) =>
      (r as { dispose?: () => void } | null | undefined)?.dispose?.(),
    );
  }
}
