import {
  BlurStyle,
  PaintStyle,
  Skia,
  type SkCanvas,
  type SkPaint,
} from "@shopify/react-native-skia";

import { HORROR_CARD_WIDTH } from "./horrorCardTypes.ts";

function drawInvertedPentagram(
  canvas: SkCanvas,
  paint: SkPaint,
  cx: number,
  cy: number,
  radius: number,
): void {
  const starOrder = [0, 2, 4, 1, 3, 0];
  const builder = Skia.PathBuilder.Make();
  starOrder.forEach((vertexIndex, step) => {
    // Point 0 straight down (Math.PI / 2) -> inverted occult pentagram
    const angle = Math.PI * 0.5 + (vertexIndex * Math.PI * 2) / 5;
    const vx = cx + Math.cos(angle) * radius;
    const vy = cy + Math.sin(angle) * radius;
    if (step === 0) {
      builder.moveTo(vx, vy);
    } else {
      builder.lineTo(vx, vy);
    }
  });
  builder.close();
  const path = builder.detach();
  try {
    canvas.drawPath(path, paint);
  } finally {
    path.dispose();
    builder.dispose();
  }
}

function drawRitualCircle(
  canvas: SkCanvas,
  paint: SkPaint,
  cx: number,
  cy: number,
  radius: number,
  strokeAlpha: number,
): void {
  const glowBlur = Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 8, true);
  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(4);
    paint.setColor(
      Skia.Color(`rgba(190, 12, 24, ${(strokeAlpha * 0.65).toFixed(2)})`),
    );
    if (glowBlur) paint.setMaskFilter(glowBlur);
    canvas.drawCircle(cx, cy, radius, paint);
    drawInvertedPentagram(canvas, paint, cx, cy, radius * 0.92);
    paint.setMaskFilter(null);

    paint.setStrokeWidth(2.0);
    paint.setColor(Skia.Color(`rgba(220, 24, 36, ${strokeAlpha.toFixed(2)})`));
    canvas.drawCircle(cx, cy, radius, paint);
    canvas.drawCircle(cx, cy, radius * 0.91, paint);
    drawInvertedPentagram(canvas, paint, cx, cy, radius * 0.91);

    // 12 arcane radial ticks between the double ritual rings
    paint.setStrokeWidth(1.6);
    Array.from({ length: 12 }, (_, idx) => (idx * Math.PI * 2) / 12).forEach(
      (angle) => {
        const r1 = radius * 0.91;
        const r2 = radius * 1.03;
        canvas.drawLine(
          cx + Math.cos(angle) * r1,
          cy + Math.sin(angle) * r1,
          cx + Math.cos(angle) * r2,
          cy + Math.sin(angle) * r2,
          paint,
        );
      },
    );

    // Inner occult eye at sigil center
    const eyeW = radius * 0.28;
    const eyeH = radius * 0.13;
    const eyeBuilder = Skia.PathBuilder.Make();
    eyeBuilder.moveTo(cx - eyeW, cy);
    eyeBuilder.quadTo(cx, cy - eyeH, cx + eyeW, cy);
    eyeBuilder.quadTo(cx, cy + eyeH, cx - eyeW, cy);
    eyeBuilder.close();
    const eyePath = eyeBuilder.detach();
    try {
      canvas.drawPath(eyePath, paint);
      canvas.drawCircle(cx, cy, eyeH * 0.42, paint);
    } finally {
      eyePath.dispose();
      eyeBuilder.dispose();
    }
  } finally {
    paint.setMaskFilter(null);
    glowBlur?.dispose();
  }
}

export function drawOccultSummoningSigil(
  canvas: SkCanvas,
  paint: SkPaint,
): void {
  const centerX = HORROR_CARD_WIDTH * 0.5;
  drawRitualCircle(canvas, paint, centerX, 1148, 418, 0.24);
  drawRitualCircle(canvas, paint, centerX, 152, 236, 0.16);
}
