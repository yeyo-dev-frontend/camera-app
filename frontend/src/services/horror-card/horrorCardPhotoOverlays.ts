import {
  PaintStyle,
  Skia,
  type SkCanvas,
  type SkFont,
  type SkPaint,
} from "@shopify/react-native-skia";

import { measureTextWidth, truncateToWidth } from "./horrorCardTextUtils.ts";
import { PHOTO_FRAME_RECT } from "./horrorCardTypes.ts";

function drawViewfinderBrackets(canvas: SkCanvas, paint: SkPaint): void {
  const { x, y, width, height } = PHOTO_FRAME_RECT;
  const pad = 16;
  const arm = 26;
  const x1 = x + pad;
  const y1 = y + pad;
  const x2 = x + width - pad;
  const y2 = y + height - pad;

  paint.reset();
  paint.setAntiAlias(true);
  paint.setStyle(PaintStyle.Stroke);
  paint.setStrokeWidth(2.4);
  paint.setColor(Skia.Color("rgba(255, 62, 74, 0.76)"));

  canvas.drawLine(x1, y1, x1 + arm, y1, paint);
  canvas.drawLine(x1, y1, x1, y1 + arm, paint);

  canvas.drawLine(x2, y1, x2 - arm, y1, paint);
  canvas.drawLine(x2, y1, x2, y1 + arm, paint);

  canvas.drawLine(x1, y2, x1 + arm, y2, paint);
  canvas.drawLine(x1, y2, x1, y2 - arm, paint);

  canvas.drawLine(x2, y2, x2 - arm, y2, paint);
  canvas.drawLine(x2, y2, x2, y2 - arm, paint);

  // Forensic calibration ticks at frame midpoints
  const midX = x + width * 0.5;
  const midY = y + height * 0.5;
  paint.setStrokeWidth(1.6);
  paint.setColor(Skia.Color("rgba(255, 62, 74, 0.52)"));
  canvas.drawLine(midX - 14, y1, midX + 14, y1, paint);
  canvas.drawLine(midX - 14, y2, midX + 14, y2, paint);
  canvas.drawLine(x1, midY - 14, x1, midY + 14, paint);
  canvas.drawLine(x2, midY - 14, x2, midY + 14, paint);
}

function drawSensorGlitchTears(canvas: SkCanvas, paint: SkPaint): void {
  const { x, y, width, height } = PHOTO_FRAME_RECT;
  const slices: readonly [number, number, number, number, string][] = [
    [x + 12, y + height - 96, 178, 2.5, "rgba(255, 28, 44, 0.34)"],
    [x + 28, y + height - 93, 142, 1.8, "rgba(56, 224, 255, 0.22)"],
    [x + width - 216, y + height * 0.62, 196, 2.2, "rgba(255, 28, 44, 0.30)"],
    [
      x + width - 198,
      y + height * 0.62 + 3,
      154,
      1.6,
      "rgba(56, 224, 255, 0.18)",
    ],
  ];
  const tearRect = Skia.XYWHRect(0, 0, 1, 1);
  try {
    paint.reset();
    slices.forEach(([sx, sy, sw, sh, color]) => {
      tearRect.setXYWH(sx, sy, sw, sh);
      paint.setColor(Skia.Color(color));
      canvas.drawRect(tearRect, paint);
    });
  } finally {
    tearRect.dispose();
  }
}

function drawClassifiedStamp(
  canvas: SkCanvas,
  paint: SkPaint,
  stampFont: SkFont,
  sealCode: string,
): void {
  // Anchor in bottom-right so ceiling/upper-side silhouettes are never occluded.
  const w = 242;
  const h = 60;
  const cx = PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width - w * 0.5 - 22;
  const cy = PHOTO_FRAME_RECT.y + PHOTO_FRAME_RECT.height - h * 0.5 - 18;
  const outer = Skia.XYWHRect(-w * 0.5, -h * 0.5, w, h);
  const inner = Skia.XYWHRect(-w * 0.5 + 5, -h * 0.5 + 5, w - 10, h - 10);

  try {
    canvas.save();
    canvas.translate(cx, cy);
    canvas.rotate(-6, 0, 0);

    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(22, 2, 6, 0.78)"));
    canvas.drawRect(outer, paint);

    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(2.4);
    paint.setColor(Skia.Color("rgba(235, 36, 48, 0.86)"));
    canvas.drawRect(outer, paint);

    paint.setStrokeWidth(1);
    paint.setColor(Skia.Color("rgba(255, 110, 120, 0.50)"));
    canvas.drawRect(inner, paint);

    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(255, 76, 88, 0.95)"));
    const title = "EVIDENCIA REAL";
    const titleW = measureTextWidth(stampFont, title);
    canvas.drawText(title, -titleW * 0.5, -4, paint, stampFont);

    const sub = truncateToWidth(stampFont, sealCode, w - 22);
    const subW = measureTextWidth(stampFont, sub);
    paint.setColor(Skia.Color("rgba(255, 185, 185, 0.86)"));
    canvas.drawText(sub, -subW * 0.5, 19, paint, stampFont);

    canvas.restore();
  } finally {
    inner.dispose();
    outer.dispose();
  }
}

function drawDiagnosticOverlayTag(
  canvas: SkCanvas,
  paint: SkPaint,
  tagFont: SkFont,
  label: string,
): void {
  const safeLabel = truncateToWidth(tagFont, label, 520);
  const textW = measureTextWidth(tagFont, safeLabel);
  const pillW = textW + 38;
  const pillH = 40;
  const px = PHOTO_FRAME_RECT.x + 20;
  const py = PHOTO_FRAME_RECT.y + PHOTO_FRAME_RECT.height - pillH - 20;
  const rect = Skia.XYWHRect(px, py, pillW, pillH);
  const rrect = Skia.RRectXY(rect, 4, 4);

  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(8, 2, 4, 0.86)"));
    canvas.drawRRect(rrect, paint);

    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(1.5);
    paint.setColor(Skia.Color("rgba(220, 28, 28, 0.68)"));
    canvas.drawRRect(rrect, paint);

    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("#ff3342"));
    canvas.drawCircle(px + 15, py + pillH * 0.5, 4.5, paint);

    paint.setColor(Skia.Color("#f4f4f5"));
    canvas.drawText(safeLabel, px + 28, py + 26, paint, tagFont);
  } finally {
    rect.dispose();
  }
}

export function drawHorrorPhotoOverlays(
  canvas: SkCanvas,
  paint: SkPaint,
  diagnosticLabel: string,
  sealCode: string,
  tagFont: SkFont,
  stampFont: SkFont,
): void {
  drawSensorGlitchTears(canvas, paint);
  drawViewfinderBrackets(canvas, paint);
  drawClassifiedStamp(canvas, paint, stampFont, sealCode);
  drawDiagnosticOverlayTag(canvas, paint, tagFont, diagnosticLabel);
}
