import {
  BlurStyle,
  ClipOp,
  FilterMode,
  MipmapMode,
  PaintStyle,
  Skia,
  TileMode,
  type SkCanvas,
  type SkFont,
  type SkImage,
  type SkPaint,
} from "@shopify/react-native-skia";

import { measureTextWidth, truncateToWidth } from "./horrorCardTextUtils.ts";
import { PHOTO_FRAME_RECT } from "./horrorCardTypes.ts";

function computeCoverSourceRect(
  imgW: number,
  imgH: number,
  targetW: number,
  targetH: number,
) {
  const imgAspect = imgW / Math.max(1, imgH);
  const dstAspect = targetW / Math.max(1, targetH);
  if (imgAspect > dstAspect) {
    const cropW = imgH * dstAspect;
    return Skia.XYWHRect((imgW - cropW) * 0.5, 0, cropW, imgH);
  }
  const cropH = imgW / dstAspect;
  return Skia.XYWHRect(0, (imgH - cropH) * 0.5, imgW, cropH);
}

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
  paint.setColor(Skia.Color("rgba(255, 62, 74, 0.72)"));

  canvas.drawLine(x1, y1, x1 + arm, y1, paint);
  canvas.drawLine(x1, y1, x1, y1 + arm, paint);

  canvas.drawLine(x2, y1, x2 - arm, y1, paint);
  canvas.drawLine(x2, y1, x2, y1 + arm, paint);

  canvas.drawLine(x1, y2, x1 + arm, y2, paint);
  canvas.drawLine(x1, y2, x1, y2 - arm, paint);

  canvas.drawLine(x2, y2, x2 - arm, y2, paint);
  canvas.drawLine(x2, y2, x2, y2 - arm, paint);
}

function drawClassifiedStamp(
  canvas: SkCanvas,
  paint: SkPaint,
  stampFont: SkFont,
  sealCode: string,
): void {
  const cx = PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width - 208;
  const cy = PHOTO_FRAME_RECT.y + 84;
  const w = 264;
  const h = 76;
  const outer = Skia.XYWHRect(-w * 0.5, -h * 0.5, w, h);
  const inner = Skia.XYWHRect(-w * 0.5 + 6, -h * 0.5 + 6, w - 12, h - 12);

  try {
    canvas.save();
    canvas.translate(cx, cy);
    canvas.rotate(-10, 0, 0);

    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(28, 2, 6, 0.62)"));
    canvas.drawRect(outer, paint);

    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(3);
    paint.setColor(Skia.Color("rgba(235, 36, 48, 0.86)"));
    canvas.drawRect(outer, paint);

    paint.setStrokeWidth(1.2);
    paint.setColor(Skia.Color("rgba(255, 110, 120, 0.55)"));
    canvas.drawRect(inner, paint);

    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(255, 86, 96, 0.92)"));
    const title = "EVIDENCIA";
    const titleW = measureTextWidth(stampFont, title);
    canvas.drawText(title, -titleW * 0.5, -3, paint, stampFont);

    const sub = truncateToWidth(stampFont, sealCode, w - 26);
    const subW = measureTextWidth(stampFont, sub);
    paint.setColor(Skia.Color("rgba(255, 185, 185, 0.85)"));
    canvas.drawText(sub, -subW * 0.5, 22, paint, stampFont);

    canvas.restore();
  } finally {
    inner.dispose();
    outer.dispose();
  }
}

function drawFilterOverlayTag(
  canvas: SkCanvas,
  paint: SkPaint,
  tagFont: SkFont,
  label: string,
): void {
  const safeLabel = truncateToWidth(tagFont, label, 560);
  const textW = measureTextWidth(tagFont, safeLabel);
  const pillW = textW + 38;
  const pillH = 40;
  const px = PHOTO_FRAME_RECT.x + 22;
  const py = PHOTO_FRAME_RECT.y + PHOTO_FRAME_RECT.height - pillH - 22;
  const rect = Skia.XYWHRect(px, py, pillW, pillH);
  const rrect = Skia.RRectXY(rect, 4, 4);

  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(8, 2, 4, 0.82)"));
    canvas.drawRRect(rrect, paint);

    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(1.5);
    paint.setColor(Skia.Color("rgba(220, 28, 28, 0.65)"));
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

export function drawHorrorPhotoFrame(
  canvas: SkCanvas,
  paint: SkPaint,
  photoImage: SkImage,
  filterLabel: string,
  sealCode: string,
  tagFont: SkFont,
  stampFont: SkFont,
): void {
  const frameRect = Skia.XYWHRect(
    PHOTO_FRAME_RECT.x,
    PHOTO_FRAME_RECT.y,
    PHOTO_FRAME_RECT.width,
    PHOTO_FRAME_RECT.height,
  );
  const frameRRect = Skia.RRectXY(frameRect, 6, 6);
  const srcRect = computeCoverSourceRect(
    photoImage.width(),
    photoImage.height(),
    PHOTO_FRAME_RECT.width,
    PHOTO_FRAME_RECT.height,
  );
  const dropBlur = Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 18, true);

  try {
    // Deep bloody shadow behind photo window
    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(0, 0, 0, 0.88)"));
    if (dropBlur) paint.setMaskFilter(dropBlur);
    canvas.drawRRect(frameRRect, paint);
    paint.setMaskFilter(null);

    canvas.save();
    canvas.clipRRect(frameRRect, ClipOp.Intersect, true);

    paint.reset();
    paint.setAntiAlias(true);
    canvas.drawImageRectOptions(
      photoImage,
      srcRect,
      frameRect,
      FilterMode.Linear,
      MipmapMode.None,
      paint,
    );

    // Subtle horror CRT scanlines across the framed photo
    paint.reset();
    paint.setColor(Skia.Color("rgba(0, 0, 0, 0.14)"));
    const scanRect = Skia.XYWHRect(
      PHOTO_FRAME_RECT.x,
      PHOTO_FRAME_RECT.y,
      PHOTO_FRAME_RECT.width,
      2,
    );
    try {
      for (
        let y = PHOTO_FRAME_RECT.y;
        y < PHOTO_FRAME_RECT.y + PHOTO_FRAME_RECT.height;
        y += 6
      ) {
        scanRect.setXYWH(PHOTO_FRAME_RECT.x, y, PHOTO_FRAME_RECT.width, 2);
        canvas.drawRect(scanRect, paint);
      }
    } finally {
      scanRect.dispose();
    }

    // Inner dark vignette inside photo edges
    const innerVignette = Skia.Shader.MakeRadialGradient(
      Skia.Point(
        PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width * 0.5,
        PHOTO_FRAME_RECT.y + PHOTO_FRAME_RECT.height * 0.5,
      ),
      PHOTO_FRAME_RECT.width * 0.68,
      [Skia.Color("transparent"), Skia.Color("rgba(5, 0, 2, 0.65)")],
      [0.54, 1],
      TileMode.Clamp,
    );
    if (innerVignette) {
      try {
        paint.reset();
        paint.setShader(innerVignette);
        canvas.drawRect(frameRect, paint);
      } finally {
        paint.setShader(null);
        innerVignette.dispose();
      }
    }

    drawViewfinderBrackets(canvas, paint);
    drawClassifiedStamp(canvas, paint, stampFont, sealCode);
    drawFilterOverlayTag(canvas, paint, tagFont, filterLabel);

    canvas.restore();

    // Crisp crimson frame stroke around photo window
    paint.reset();
    paint.setAntiAlias(true);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(2.6);
    paint.setColor(Skia.Color("rgba(220, 28, 28, 0.85)"));
    canvas.drawRRect(frameRRect, paint);
  } finally {
    paint.setMaskFilter(null);
    dropBlur?.dispose();
    srcRect.dispose();
    frameRect.dispose();
  }
}
