import {
  BlendMode,
  BlurStyle,
  PaintStyle,
  Skia,
  StrokeCap,
  TileMode,
  type SkCanvas,
  type SkHostRect,
  type SkPaint,
} from "@shopify/react-native-skia";

import type { DetectedFaceLandmarks } from "../../types/faceDetection";
import {
  drawAlmondEyeFill,
  drawFeatheredPolygon,
  drawRadialGradientDisc,
} from "./faceFeaturePrimitives.ts";

/** Pixel-space frame aligned with the eyes: origin, right and down axes. */
interface FaceFrame {
  readonly lx: number;
  readonly ly: number;
  readonly rx: number;
  readonly ry: number;
  readonly mx: number;
  readonly my: number;
  readonly d: number;
  readonly ax: number;
  readonly ay: number;
  readonly dx: number;
  readonly dy: number;
  readonly angleDeg: number;
}

function faceFrame(
  face: DetectedFaceLandmarks,
  outW: number,
  outH: number,
): FaceFrame {
  "worklet";
  const lx = face.leftEye.x * outW;
  const ly = face.leftEye.y * outH;
  const rx = face.rightEye.x * outW;
  const ry = face.rightEye.y * outH;
  const d = Math.max(16, Math.hypot(rx - lx, ry - ly));
  const ax = (rx - lx) / d;
  const ay = (ry - ly) / d;
  return {
    lx,
    ly,
    rx,
    ry,
    mx: (lx + rx) / 2,
    my: (ly + ry) / 2,
    d,
    ax,
    ay,
    dx: -ay,
    dy: ax,
    angleDeg: (Math.atan2(ry - ly, rx - lx) * 180) / Math.PI,
  };
}

/** Black tears that slowly run down from both eyes (POSEÍDO). */
export function drawBlackTears(
  canvas: SkCanvas,
  paint: SkPaint,
  face: DetectedFaceLandmarks,
  outW: number,
  outH: number,
  phase: number,
): void {
  "worklet";
  const f = faceFrame(face, outW, outH);
  const run = 0.55 + 0.25 * (0.5 + 0.5 * Math.sin(phase * Math.PI * 2));
  const eyes: readonly [number, number][] = [
    [f.lx, f.ly],
    [f.rx, f.ry],
  ];
  for (let i = 0; i < eyes.length; i++) {
    const [ex, ey] = eyes[i];
    const sx = ex + f.dx * f.d * 0.16;
    const sy = ey + f.dy * f.d * 0.16;
    const tx = ex + f.dx * f.d * run;
    const ty = ey + f.dy * f.d * run;
    // Tapered streak: wide under the eye, thin where it runs out.
    const wTop = f.d * 0.06;
    const wEnd = f.d * 0.022;
    drawFeatheredPolygon(
      canvas,
      paint,
      [
        { x: (sx - f.ax * wTop) / outW, y: (sy - f.ay * wTop) / outH },
        { x: (tx - f.ax * wEnd) / outW, y: (ty - f.ay * wEnd) / outH },
        { x: (tx + f.ax * wEnd) / outW, y: (ty + f.ay * wEnd) / outH },
        { x: (sx + f.ax * wTop) / outW, y: (sy + f.ay * wTop) / outH },
      ],
      outW,
      outH,
      "rgba(6, 0, 3, 0.82)",
      Math.max(1, f.d * 0.018),
      BlendMode.Multiply,
    );
    paint.setColor(Skia.Color("rgba(8, 0, 3, 0.78)"));
    canvas.drawCircle(tx, ty, Math.max(2, f.d * 0.04), paint);
  }
}

/** Two curved horns rising from the forehead (DEMONIO). */
export function drawDemonHorns(
  canvas: SkCanvas,
  paint: SkPaint,
  face: DetectedFaceLandmarks,
  outW: number,
  outH: number,
): void {
  "worklet";
  const f = faceFrame(face, outW, outH);
  // "up" is the opposite of the face's down axis.
  const ux = -f.dx;
  const uy = -f.dy;
  const pt = (side: number, along: number, up: number) => {
    "worklet";
    return {
      x: f.mx + f.ax * f.d * along * side + ux * f.d * up,
      y: f.my + f.ay * f.d * along * side + uy * f.d * up,
    };
  };
  const blur = Skia.MaskFilter.MakeBlur(
    BlurStyle.Normal,
    Math.max(0.8, f.d * 0.012),
    true,
  );
  for (const side of [-1, 1]) {
    const b1 = pt(side, 0.3, 0.62);
    const b2 = pt(side, 0.62, 0.55);
    const c1 = pt(side, 0.36, 1.12);
    const tip = pt(side, 0.86, 1.42);
    const c2 = pt(side, 0.86, 0.95);
    const builder = Skia.PathBuilder.Make();
    builder.moveTo(b1.x, b1.y);
    builder.quadTo(c1.x, c1.y, tip.x, tip.y);
    builder.quadTo(c2.x, c2.y, b2.x, b2.y);
    builder.close();
    const path = builder.detach();
    builder.dispose();
    const base = pt(side, 0.46, 0.58);
    const shader = Skia.Shader.MakeLinearGradient(
      Skia.Point(base.x, base.y),
      Skia.Point(tip.x, tip.y),
      [
        Skia.Color("rgba(40, 4, 6, 0.96)"),
        Skia.Color("rgba(120, 18, 14, 0.96)"),
        Skia.Color("rgba(18, 6, 6, 0.98)"),
      ],
      [0, 0.55, 1],
      TileMode.Clamp,
    );
    try {
      paint.setShader(shader);
      paint.setMaskFilter(blur);
      paint.setBlendMode(BlendMode.SrcOver);
      canvas.drawPath(path, paint);
    } finally {
      paint.setShader(null);
      paint.setMaskFilter(null);
      shader.dispose();
      path.dispose();
    }
  }
  blur.dispose();
}

/** Fiery demon irises inside blackened eyes (DEMONIO). */
export function drawDemonEyes(
  canvas: SkCanvas,
  paint: SkPaint,
  rect: SkHostRect,
  face: DetectedFaceLandmarks,
  outW: number,
  outH: number,
  phase: number,
): void {
  "worklet";
  const f = faceFrame(face, outW, outH);
  const halfW = f.d * 0.25;
  const halfH = halfW * (face.eyesClosed ? 0.3 : 0.5);
  const pulse = 0.8 + 0.2 * Math.sin(phase * Math.PI * 4);
  const eyes: readonly [number, number][] = [
    [f.lx, f.ly],
    [f.rx, f.ry],
  ];
  for (let i = 0; i < eyes.length; i++) {
    const [ex, ey] = eyes[i];
    drawAlmondEyeFill(
      canvas,
      paint,
      rect,
      ex,
      ey,
      halfW,
      halfH,
      f.angleDeg,
      "rgba(2, 0, 0, 0.96)",
      Math.max(2.5, halfW * 0.25),
    );
    if (face.eyesClosed) continue;
    drawRadialGradientDisc(
      canvas,
      paint,
      rect,
      ex,
      ey,
      halfW * 0.62,
      [
        `rgba(255, 236, 140, ${(0.95 * pulse).toFixed(2)})`,
        `rgba(255, 96, 8, ${(0.85 * pulse).toFixed(2)})`,
        `rgba(150, 0, 0, ${(0.55 * pulse).toFixed(2)})`,
        "transparent",
      ],
      [0, 0.25, 0.6, 1],
      BlendMode.Screen,
    );
  }
}

/** Empty sockets, nose cavity and stitched teeth (CALAVERA). */
export function drawSkullDetails(
  canvas: SkCanvas,
  paint: SkPaint,
  rect: SkHostRect,
  face: DetectedFaceLandmarks,
  outW: number,
  outH: number,
): void {
  "worklet";
  const f = faceFrame(face, outW, outH);
  const eyes: readonly [number, number][] = [
    [f.lx, f.ly],
    [f.rx, f.ry],
  ];
  for (let i = 0; i < eyes.length; i++) {
    const [ex, ey] = eyes[i];
    drawAlmondEyeFill(
      canvas,
      paint,
      rect,
      ex + f.dx * f.d * 0.03,
      ey + f.dy * f.d * 0.03,
      f.d * 0.4,
      f.d * 0.34,
      f.angleDeg,
      "rgba(0, 0, 0, 0.95)",
      f.d * 0.09,
    );
  }

  // Inverted-heart nose cavity between the eyes and the mouth.
  const at = (along: number, down: number) => {
    "worklet";
    return {
      x: (f.mx + f.ax * f.d * along + f.dx * f.d * down) / outW,
      y: (f.my + f.ay * f.d * along + f.dy * f.d * down) / outH,
    };
  };
  drawFeatheredPolygon(
    canvas,
    paint,
    [
      at(-0.04, 0.42),
      at(-0.17, 0.7),
      at(0, 0.64),
      at(0.17, 0.7),
      at(0.04, 0.42),
    ],
    outW,
    outH,
    "rgba(0, 0, 0, 0.92)",
    f.d * 0.04,
    BlendMode.SrcOver,
  );

  // Teeth: a dark gum line with vertical gaps across the mouth.
  const cx = face.mouth.x * outW;
  const cy = face.mouth.y * outH;
  const halfMouth = Math.max(f.d * 0.32, face.mouth.width * outW * 0.62);
  const toothH = f.d * 0.1;
  paint.setStyle(PaintStyle.Stroke);
  paint.setStrokeCap(StrokeCap.Round);
  paint.setBlendMode(BlendMode.SrcOver);
  try {
    paint.setColor(Skia.Color("rgba(12, 4, 4, 0.85)"));
    paint.setStrokeWidth(Math.max(1.5, f.d * 0.045));
    canvas.drawLine(
      cx - f.ax * halfMouth,
      cy - f.ay * halfMouth,
      cx + f.ax * halfMouth,
      cy + f.ay * halfMouth,
      paint,
    );
    paint.setStrokeWidth(Math.max(1, f.d * 0.014));
    const teeth = 7;
    for (let t = 0; t <= teeth; t++) {
      const k = -1 + (2 * t) / teeth;
      const bx = cx + f.ax * halfMouth * k;
      const by = cy + f.ay * halfMouth * k;
      canvas.drawLine(
        bx - f.dx * toothH,
        by - f.dy * toothH,
        bx + f.dx * toothH,
        by + f.dy * toothH,
        paint,
      );
    }
  } finally {
    paint.setStyle(PaintStyle.Fill);
  }
}
