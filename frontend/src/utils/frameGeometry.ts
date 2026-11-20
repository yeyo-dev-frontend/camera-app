import type { FrameGeometry } from "../types/filters";

// Counter-rotation documented by VisionCamera. Keep effects in upright photo space.
export function getFrameGeometry(
  width: number,
  height: number,
  orientation: string,
  mirrored: boolean,
): FrameGeometry {
  "worklet";
  const sideways = orientation === "left" || orientation === "right";
  return {
    width: sideways ? height : width,
    height: sideways ? width : height,
    rotation:
      orientation === "left"
        ? 90
        : orientation === "right"
          ? -90
          : orientation === "down"
            ? 180
            : 0,
    mirrored,
  };
}
