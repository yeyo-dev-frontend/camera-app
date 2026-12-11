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
  const blur = Skia.MaskFilter.MakeBlur(
    BlurStyle.Normal,
    Math.max(1, f.d * 0.01),
    true,
  );
  try {
    paint.setMaskFilter(blur);
    paint.setBlendMode(BlendMode.Multiply);
    paint.setStyle(PaintStyle.Fill);
    for (let i = 0; i < eyes.length; i++) {
      const [ex, ey] = eyes[i];
      // An organic stream: overlapping blobs that thin out and wobble as
      // they run down the cheek, ending in a heavy drop.
      const STEPS = 64;
      const startOff = 0.08;
      const wobbleSide = i === 0 ? 1 : -1;
      for (let k = 0; k <= STEPS; k++) {
        const t = k / STEPS;
        const along = startOff + (run - startOff) * t;
        const wobble =
          Math.sin(t * Math.PI * 2.4 + i) * f.d * 0.012 * wobbleSide;
        const cx = ex + f.dx * f.d * along + f.ax * wobble;
        const cy = ey + f.dy * f.d * along + f.ay * wobble;
        const r = f.d * (0.03 - 0.016 * Math.pow(t, 0.7));
        paint.setColor(Skia.Color(`rgba(10, 0, 4, ${0.22 + 0.1 * t})`));
        canvas.drawCircle(cx, cy, Math.max(1, r), paint);
      }
      const endWobble = Math.sin(Math.PI * 2.4 + i) * f.d * 0.012 * wobbleSide;
      const dropX = ex + f.dx * f.d * (run + 0.025) + f.ax * endWobble;
      const dropY = ey + f.dy * f.d * (run + 0.025) + f.ay * endWobble;
      paint.setColor(Skia.Color("rgba(6, 0, 2, 0.85)"));
      canvas.drawCircle(dropX, dropY, Math.max(1.5, f.d * 0.026), paint);
    }
  } finally {
    paint.setMaskFilter(null);
    paint.setBlendMode(BlendMode.SrcOver);
    blur.dispose();
  }
}

/**
 * Two thick, ridged horns that tear out of the forehead (DEMONIO).
 * Each horn is a tapered tube built along a cubic centre line, shaded like
 * dark keratin with growth rings, a rim highlight and bloody torn skin at
 * the base, so it reads as a solid object instead of a flat cut-out.
 */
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
  const STEPS = 18;
  const soft = Skia.MaskFilter.MakeBlur(
    BlurStyle.Normal,
    Math.max(0.6, f.d * 0.006),
    true,
  );
  const wide = Skia.MaskFilter.MakeBlur(
    BlurStyle.Normal,
    Math.max(1.5, f.d * 0.05),
    true,
  );
  try {
    for (const side of [-1, 1]) {
      // Root at the hairline, sweep outward, then hook back in at the tip.
      const p0 = pt(side, 0.42, 0.92);
      const p1 = pt(side, 0.84, 1.18);
      const p2 = pt(side, 0.9, 1.72);
      const p3 = pt(side, 0.62, 2.02);
      const at = (t: number) => {
        "worklet";
        const u = 1 - t;
        const a = u * u * u;
        const b = 3 * u * u * t;
        const c = 3 * u * t * t;
        const e = t * t * t;
        return {
          x: a * p0.x + b * p1.x + c * p2.x + e * p3.x,
          y: a * p0.y + b * p1.y + c * p2.y + e * p3.y,
        };
      };
      const baseW = f.d * 0.2;
      const left: { x: number; y: number }[] = [];
      const right: { x: number; y: number }[] = [];
      const mids: {
        x: number;
        y: number;
        nx: number;
        ny: number;
        w: number;
      }[] = [];
      for (let i = 0; i <= STEPS; i++) {
        const t = i / STEPS;
        const c = at(t);
        const n0 = at(Math.max(0, t - 0.02));
        const n1 = at(Math.min(1, t + 0.02));
        const tx = n1.x - n0.x;
        const ty = n1.y - n0.y;
        const tl = Math.max(1e-3, Math.hypot(tx, ty));
        const nx = -ty / tl;
        const ny = tx / tl;
        const w = baseW * Math.pow(1 - t, 0.85) + f.d * 0.004;
        left.push({ x: c.x + nx * w, y: c.y + ny * w });
        right.push({ x: c.x - nx * w, y: c.y - ny * w });
        mids.push({ x: c.x, y: c.y, nx, ny, w });
      }

      // 1. Torn skin and blood where the horn breaks through.
      const root = mids[0];
      paint.setBlendMode(BlendMode.SrcOver);
      paint.setStyle(PaintStyle.Fill);
      paint.setMaskFilter(wide);
      paint.setColor(Skia.Color("rgba(92, 2, 8, 0.8)"));
      canvas.drawOval(
        Skia.XYWHRect(
          root.x - baseW * 1.5,
          root.y - baseW * 0.7,
          baseW * 3,
          baseW * 1.4,
        ),
        paint,
      );
      paint.setMaskFilter(null);

      // 2. Horn body: dark keratin, lighter in the middle, charred tip.
      const builder = Skia.PathBuilder.Make();
      builder.moveTo(left[0].x, left[0].y);
      for (let i = 1; i < left.length; i++)
        builder.lineTo(left[i].x, left[i].y);
      for (let i = right.length - 1; i >= 0; i--)
        builder.lineTo(right[i].x, right[i].y);
      builder.close();
      const body = builder.detach();
      builder.dispose();
      const tip = mids[mids.length - 1];
      const along = Skia.Shader.MakeLinearGradient(
        Skia.Point(root.x, root.y),
        Skia.Point(tip.x, tip.y),
        [
          Skia.Color("rgb(58, 22, 14)"),
          Skia.Color("rgb(74, 32, 20)"),
          Skia.Color("rgb(40, 16, 10)"),
          Skia.Color("rgb(8, 4, 3)"),
        ],
        [0, 0.35, 0.72, 1],
        TileMode.Clamp,
      );
      try {
        paint.setShader(along);
        paint.setMaskFilter(soft);
        canvas.drawPath(body, paint);
      } finally {
        paint.setShader(null);
        along.dispose();
      }

      // 3. Cylindrical shading: dark core edge + warm rim highlight.
      paint.setStyle(PaintStyle.Stroke);
      paint.setStrokeCap(StrokeCap.Round);
      for (let i = 0; i < mids.length - 1; i++) {
        const m0 = mids[i];
        const m1 = mids[i + 1];
        const fade = 1 - i / mids.length;
        // shadow side
        paint.setColor(Skia.Color(`rgba(5, 2, 1, ${0.55 * fade})`));
        paint.setStrokeWidth(Math.max(1, m0.w * 0.55));
        canvas.drawLine(
          m0.x - m0.nx * m0.w * 0.62,
          m0.y - m0.ny * m0.w * 0.62,
          m1.x - m1.nx * m1.w * 0.62,
          m1.y - m1.ny * m1.w * 0.62,
          paint,
        );
        // light side
        paint.setColor(Skia.Color(`rgba(255, 196, 160, ${0.22 * fade})`));
        paint.setStrokeWidth(Math.max(0.8, m0.w * 0.2));
        canvas.drawLine(
          m0.x + m0.nx * m0.w * 0.5,
          m0.y + m0.ny * m0.w * 0.5,
          m1.x + m1.nx * m1.w * 0.5,
          m1.y + m1.ny * m1.w * 0.5,
          paint,
        );
      }

      // 4. Growth rings across the horn.
      paint.setStrokeWidth(Math.max(0.8, f.d * 0.009));
      for (let i = 2; i < mids.length - 3; i += 2) {
        const m = mids[i];
        const ring = Skia.PathBuilder.Make();
        const tipward = mids[i + 1];
        const bx = (tipward.x - m.x) * 0.6;
        const by = (tipward.y - m.y) * 0.6;
        ring.moveTo(m.x + m.nx * m.w * 0.95, m.y + m.ny * m.w * 0.95);
        ring.quadTo(
          m.x + bx,
          m.y + by,
          m.x - m.nx * m.w * 0.95,
          m.y - m.ny * m.w * 0.95,
        );
        const ringPath = ring.detach();
        ring.dispose();
        paint.setColor(Skia.Color("rgba(12, 4, 2, 0.6)"));
        canvas.drawPath(ringPath, paint);
        ringPath.dispose();
      }
      paint.setMaskFilter(null);

      // 5. Outline so the silhouette stays crisp over bright backgrounds.
      paint.setColor(Skia.Color("rgba(6, 2, 1, 0.75)"));
      paint.setStrokeWidth(Math.max(0.8, f.d * 0.008));
      canvas.drawPath(body, paint);
      body.dispose();

      // 6. Thick blood running down the forehead from the wound:
      // tapered streaks with a heavy drop and a wet highlight.
      const drips = [
        { o: -0.65, l: 0.34, w: 0.034 },
        { o: 0.1, l: 0.22, w: 0.026 },
        { o: 0.7, l: 0.5, w: 0.04 },
      ];
      paint.setStyle(PaintStyle.Fill);
      for (const dr of drips) {
        const sx = root.x + root.nx * baseW * dr.o;
        const sy = root.y + root.ny * baseW * dr.o;
        const ex = sx + f.dx * f.d * dr.l;
        const ey = sy + f.dy * f.d * dr.l;
        const wTop = f.d * dr.w;
        const wEnd = wTop * 0.7;
        drawFeatheredPolygon(
          canvas,
          paint,
          [
            { x: (sx - f.ax * wTop) / outW, y: (sy - f.ay * wTop) / outH },
            { x: (ex - f.ax * wEnd) / outW, y: (ey - f.ay * wEnd) / outH },
            { x: (ex + f.ax * wEnd) / outW, y: (ey + f.ay * wEnd) / outH },
            { x: (sx + f.ax * wTop) / outW, y: (sy + f.ay * wTop) / outH },
          ],
          outW,
          outH,
          "rgba(96, 2, 8, 0.92)",
          Math.max(0.6, f.d * 0.004),
        );
        paint.setColor(Skia.Color("rgba(110, 4, 10, 0.95)"));
        canvas.drawCircle(ex, ey, wEnd * 1.25, paint);
        paint.setColor(Skia.Color("rgba(255, 140, 140, 0.35)"));
        canvas.drawCircle(
          ex - f.ax * wEnd * 0.45,
          ey - f.ay * wEnd * 0.45,
          Math.max(0.6, wEnd * 0.4),
          paint,
        );
      }
      paint.setStyle(PaintStyle.Fill);
    }
  } finally {
    paint.setMaskFilter(null);
    paint.setStyle(PaintStyle.Fill);
    paint.setBlendMode(BlendMode.SrcOver);
    soft.dispose();
    wide.dispose();
  }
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
