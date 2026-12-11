import {
  BlurStyle,
  PaintStyle,
  Skia,
  StrokeCap,
  type SkCanvas,
  type SkPaint,
} from "@shopify/react-native-skia";

import { drawHorrorBloodOverlays } from "./horrorCardBloodDrips.ts";
import {
  CARD_MARGIN,
  HORROR_CARD_HEIGHT,
  HORROR_CARD_WIDTH,
} from "./horrorCardTypes.ts";

function drawGothicCornerOrnament(
  canvas: SkCanvas,
  paint: SkPaint,
  x: number,
  y: number,
  dirX: 1 | -1,
  dirY: 1 | -1,
): void {
  const arm = 48;
  const innerArm = 26;
  paint.reset();
  paint.setAntiAlias(true);
  paint.setStyle(PaintStyle.Stroke);
  paint.setStrokeWidth(4.5);
  paint.setColor(Skia.Color("#dc1c1c"));
  canvas.drawLine(x, y, x + dirX * arm, y, paint);
  canvas.drawLine(x, y, x, y + dirY * arm, paint);

  paint.setStrokeWidth(1.8);
  paint.setColor(Skia.Color("rgba(255, 110, 120, 0.7)"));
  const ix = x + dirX * 10;
  const iy = y + dirY * 10;
  canvas.drawLine(ix, iy, ix + dirX * innerArm, iy, paint);
  canvas.drawLine(ix, iy, ix, iy + dirY * innerArm, paint);

  const dx = x + dirX * 16;
  const dy = y + dirY * 16;
  const builder = Skia.PathBuilder.Make();
  builder.moveTo(dx, dy - 5);
  builder.lineTo(dx + 5, dy);
  builder.lineTo(dx, dy + 5);
  builder.lineTo(dx - 5, dy);
  builder.close();
  const diamond = builder.detach();
  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("#ff3b47"));
    canvas.drawPath(diamond, paint);
  } finally {
    diamond.dispose();
    builder.dispose();
  }
}

function drawClawScratches(canvas: SkCanvas, paint: SkPaint): void {
  paint.reset();
  paint.setAntiAlias(true);
  paint.setStyle(PaintStyle.Stroke);
  paint.setStrokeCap(StrokeCap.Round);

  // 4-slash beast claw gouge clusters raking across the cursed frame margins
  const gougeClusters: readonly [number, number, number, number][] = [
    [10, 382, 68, 464],
    [1012, 594, 1070, 682],
    [12, 1152, 72, 1238],
    [1008, 1252, 1068, 1334],
  ];

  gougeClusters.forEach(([bx1, by1, bx2, by2]) => {
    [0, 1, 2, 3].forEach((clawIdx) => {
      const offsetY = clawIdx * 15;
      const offsetX = (clawIdx - 1.5) * 3;
      const w = clawIdx === 1 || clawIdx === 2 ? 3.2 : 2.1;

      paint.setStrokeWidth(w + 2.2);
      paint.setColor(Skia.Color("rgba(18, 0, 3, 0.72)"));
      canvas.drawLine(
        bx1 + offsetX,
        by1 + offsetY,
        bx2 + offsetX,
        by2 + offsetY,
        paint,
      );

      paint.setStrokeWidth(w);
      paint.setColor(Skia.Color("rgba(210, 18, 30, 0.58)"));
      canvas.drawLine(
        bx1 + offsetX,
        by1 + offsetY,
        bx2 + offsetX,
        by2 + offsetY,
        paint,
      );
    });
  });
}

export function drawHorrorCardBordersAndBlood(
  canvas: SkCanvas,
  paint: SkPaint,
): void {
  const outerW = HORROR_CARD_WIDTH - CARD_MARGIN * 2;
  const outerH = HORROR_CARD_HEIGHT - CARD_MARGIN * 2;
  const outerRect = Skia.XYWHRect(CARD_MARGIN, CARD_MARGIN, outerW, outerH);
  const innerRect = Skia.XYWHRect(
    CARD_MARGIN + 11,
    CARD_MARGIN + 11,
    outerW - 22,
    outerH - 22,
  );
  const glowBlur = Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 9, true);

  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(5);
    paint.setColor(Skia.Color("rgba(190, 14, 24, 0.45)"));
    if (glowBlur) paint.setMaskFilter(glowBlur);
    canvas.drawRect(outerRect, paint);
    paint.setMaskFilter(null);

    paint.setStrokeWidth(2.6);
    paint.setColor(Skia.Color("#9e111b"));
    canvas.drawRect(outerRect, paint);

    paint.setStrokeWidth(1.2);
    paint.setColor(Skia.Color("rgba(255, 62, 74, 0.28)"));
    canvas.drawRect(innerRect, paint);

    drawGothicCornerOrnament(canvas, paint, CARD_MARGIN, CARD_MARGIN, 1, 1);
    drawGothicCornerOrnament(
      canvas,
      paint,
      HORROR_CARD_WIDTH - CARD_MARGIN,
      CARD_MARGIN,
      -1,
      1,
    );
    drawGothicCornerOrnament(
      canvas,
      paint,
      CARD_MARGIN,
      HORROR_CARD_HEIGHT - CARD_MARGIN,
      1,
      -1,
    );
    drawGothicCornerOrnament(
      canvas,
      paint,
      HORROR_CARD_WIDTH - CARD_MARGIN,
      HORROR_CARD_HEIGHT - CARD_MARGIN,
      -1,
      -1,
    );

    drawClawScratches(canvas, paint);
    drawHorrorBloodOverlays(canvas, paint);
  } finally {
    paint.setMaskFilter(null);
    glowBlur?.dispose();
    innerRect.dispose();
    outerRect.dispose();
  }
}
