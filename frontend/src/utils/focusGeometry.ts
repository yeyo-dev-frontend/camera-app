import type { FocusPoint2D, NormalizeFocusOptions } from "../types/camera";

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(1, Math.max(0, value));
}

export function normalizeFocusPoint(
  point: FocusPoint2D,
  {
    width,
    height,
    orientation = "up",
    isMirrored = false,
    flipHorizontal = false,
    frameWidth = 0,
    frameHeight = 0,
  }: NormalizeFocusOptions,
): FocusPoint2D {
  if (!width || !height || width <= 0 || height <= 0) {
    return { x: 0.5, y: 0.5 };
  }

  let x = clamp01(point.x / width);
  let y = clamp01(point.y / height);
  // Undo the centered aspect-fill crop used by drawAndroidFrame.
  if (frameWidth > 0 && frameHeight > 0) {
    const sideways = orientation === "left" || orientation === "right";
    const sourceWidth = sideways ? frameHeight : frameWidth;
    const sourceHeight = sideways ? frameWidth : frameHeight;
    const scale = Math.max(width / sourceWidth, height / sourceHeight);
    x = (x * width + (sourceWidth * scale - width) / 2) / (sourceWidth * scale);
    y =
      (y * height + (sourceHeight * scale - height) / 2) /
      (sourceHeight * scale);
  }

  if (Boolean(isMirrored) !== Boolean(flipHorizontal)) {
    x = 1 - x;
  }

  switch (orientation) {
    case "down":
      return { x: 1 - x, y: 1 - y };
    case "left":
      return { x: y, y: 1 - x };
    case "right":
      return { x: 1 - y, y: x };
    case "up":
    default:
      return { x, y };
  }
}
