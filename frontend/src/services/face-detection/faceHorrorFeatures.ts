import {
  BlendMode,
  type SkCanvas,
  type SkHostRect,
  type SkPaint,
} from "@shopify/react-native-skia";

import type {
  ActiveFaceEffectMode,
  DetectedFaceLandmarks,
  NormalizedPoint,
} from "../../types/faceDetection";
import {
  drawAlmondEyeFill,
  drawFeatheredPolygon,
  drawRadialGradientDisc,
} from "./faceFeaturePrimitives.ts";

export function drawEyeDarkeningAndGlint(
  canvas: SkCanvas,
  paint: SkPaint,
  rect: SkHostRect,
  face: DetectedFaceLandmarks,
  mode: ActiveFaceEffectMode,
  outW: number,
  outH: number,
  phase: number,
): void {
  "worklet";
  const lx = face.leftEye.x * outW;
  const ly = face.leftEye.y * outH;
  const rx = face.rightEye.x * outW;
  const ry = face.rightEye.y * outH;
  const eyeDist = Math.max(16, Math.hypot(rx - lx, ry - ly));
  const angleDeg = (Math.atan2(ry - ly, Math.max(1, rx - lx)) * 180) / Math.PI;
  const eyeHalfW = eyeDist * 0.24;
  const eyeHalfH = eyeHalfW * (face.eyesClosed ? 0.3 : 0.46);
  const feather = Math.max(2.5, eyeHalfW * 0.28);

  const eyePairs: readonly [
    number,
    number,
    readonly NormalizedPoint[] | undefined,
  ][] = [
    [lx, ly, face.leftEyeContour],
    [rx, ry, face.rightEyeContour],
  ];

  for (let i = 0; i < eyePairs.length; i++) {
    const [ex, ey, contour] = eyePairs[i];

    if (mode === "possessed") {
      if (contour && contour.length >= 4) {
        drawFeatheredPolygon(
          canvas,
          paint,
          contour,
          outW,
          outH,
          "rgba(4, 0, 5, 0.94)",
          feather,
          BlendMode.SrcOver,
        );
      } else {
        drawAlmondEyeFill(
          canvas,
          paint,
          rect,
          ex,
          ey,
          eyeHalfW,
          eyeHalfH,
          angleDeg,
          "rgba(4, 0, 5, 0.92)",
          feather,
        );
      }

      if (!face.eyesClosed) {
        const pulse = 0.72 + 0.28 * Math.sin(phase * Math.PI * 2);
        const glintR = Math.max(2.2, eyeHalfW * 0.28);
        drawRadialGradientDisc(
          canvas,
          paint,
          rect,
          ex,
          ey,
          glintR,
          [
            `rgba(255, 210, 180, ${(0.75 * pulse).toFixed(2)})`,
            `rgba(190, 14, 24, ${(0.65 * pulse).toFixed(2)})`,
            "transparent",
          ],
          [0, 0.45, 1],
          BlendMode.Screen,
        );
      }
    } else if (mode === "smile") {
      drawRadialGradientDisc(
        canvas,
        paint,
        rect,
        ex,
        ey,
        eyeHalfW * 1.15,
        ["rgba(8, 2, 10, 0.28)", "rgba(22, 6, 12, 0.45)", "transparent"],
        [0, 0.55, 1],
        BlendMode.Multiply,
      );
      if (!face.eyesClosed) {
        // Tiny pinpoint pupils: the unblinking stare of the grin.
        drawRadialGradientDisc(
          canvas,
          paint,
          rect,
          ex,
          ey,
          Math.max(1.6, eyeHalfW * 0.17),
          ["rgba(0, 0, 0, 0.95)", "rgba(0, 0, 0, 0.6)", "transparent"],
          [0, 0.6, 1],
          BlendMode.SrcOver,
        );
      }
    } else if (mode === "wraith") {
      if (contour && contour.length >= 4) {
        drawFeatheredPolygon(
          canvas,
          paint,
          contour,
          outW,
          outH,
          "rgba(0, 1, 4, 0.96)",
          feather * 1.4,
          BlendMode.SrcOver,
        );
      } else {
        drawAlmondEyeFill(
          canvas,
          paint,
          rect,
          ex,
          ey,
          eyeHalfW * 1.12,
          eyeHalfH * 1.25,
          angleDeg,
          "rgba(0, 1, 4, 0.96)",
          feather * 1.35,
        );
      }
    }
  }
}

export function drawMouthAbyss(
  canvas: SkCanvas,
  paint: SkPaint,
  rect: SkHostRect,
  face: DetectedFaceLandmarks,
  outW: number,
  outH: number,
): void {
  "worklet";
  if (face.mouth.openness <= 0.16) return;
  const openT = Math.min(1, (face.mouth.openness - 0.16) / 0.84);
  const mx = face.mouth.x * outW;
  const my = face.mouth.y * outH;
  const fw = face.bounds.width * outW;
  const feather = Math.max(3, fw * 0.025);

  if (face.mouthInnerContour && face.mouthInnerContour.length >= 6) {
    drawFeatheredPolygon(
      canvas,
      paint,
      face.mouthInnerContour,
      outW,
      outH,
      `rgba(2, 0, 3, ${(0.55 + openT * 0.42).toFixed(2)})`,
      feather,
      BlendMode.SrcOver,
    );
    return;
  }

  const rx = Math.max(10, face.mouth.width * outW * 0.48);
  const ry = Math.max(6, rx * (0.28 + openT * 0.55));
  const angleDeg =
    (Math.atan2(
      (face.rightEye.y - face.leftEye.y) * outH,
      Math.max(1, (face.rightEye.x - face.leftEye.x) * outW),
    ) *
      180) /
    Math.PI;
  drawAlmondEyeFill(
    canvas,
    paint,
    rect,
    mx,
    my,
    rx,
    ry,
    angleDeg,
    `rgba(3, 0, 4, ${(0.52 + openT * 0.44).toFixed(2)})`,
    feather * 1.3,
  );
}

export function drawWraithAura(
  canvas: SkCanvas,
  paint: SkPaint,
  rect: SkHostRect,
  face: DetectedFaceLandmarks,
  outW: number,
  outH: number,
): void {
  "worklet";
  const fx = face.bounds.x * outW;
  const fy = face.bounds.y * outH;
  const fw = face.bounds.width * outW;
  const fh = face.bounds.height * outH;
  const auraR = Math.max(fw, fh) * 0.62;
  drawRadialGradientDisc(
    canvas,
    paint,
    rect,
    fx + fw * 0.5,
    fy + fh * 0.48,
    auraR,
    ["rgba(185, 224, 238, 0.10)", "rgba(55, 92, 114, 0.08)", "transparent"],
    [0, 0.65, 1],
    BlendMode.Screen,
  );
}
