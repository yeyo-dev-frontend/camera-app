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
  type SkImageFilter,
  type SkPaint,
} from "@shopify/react-native-skia";

import { drawHorrorPhotoOverlays } from "./horrorCardPhotoOverlays.ts";
import { PHOTO_FRAME_RECT } from "./horrorCardTypes.ts";

export interface SimpleRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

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

/**
 * Fits 100% of the captured photo inside `frame` without cropping a single pixel,
 * preserving ceiling, doorway, and edge silhouettes across all aspect ratios.
 */
export function computeContainDestRect(
  imgW: number,
  imgH: number,
  frame: SimpleRect = PHOTO_FRAME_RECT,
): SimpleRect {
  const safeW = Math.max(1, imgW);
  const safeH = Math.max(1, imgH);
  const scale = Math.min(frame.width / safeW, frame.height / safeH);
  const drawW = Math.max(1, Math.round(safeW * scale));
  const drawH = Math.max(1, Math.round(safeH * scale));
  return {
    x: Math.round(frame.x + (frame.width - drawW) * 0.5),
    y: Math.round(frame.y + (frame.height - drawH) * 0.5),
    width: drawW,
    height: drawH,
  };
}

export function drawHorrorPhotoFrame(
  canvas: SkCanvas,
  paint: SkPaint,
  photoImage: SkImage,
  diagnosticLabel: string,
  sealCode: string,
  tagFont: SkFont,
  stampFont: SkFont,
): void {
  const imgW = photoImage.width();
  const imgH = photoImage.height();
  const frameRect = Skia.XYWHRect(
    PHOTO_FRAME_RECT.x,
    PHOTO_FRAME_RECT.y,
    PHOTO_FRAME_RECT.width,
    PHOTO_FRAME_RECT.height,
  );
  const frameRRect = Skia.RRectXY(frameRect, 6, 6);
  const coverSrcRect = computeCoverSourceRect(
    imgW,
    imgH,
    PHOTO_FRAME_RECT.width,
    PHOTO_FRAME_RECT.height,
  );
  const fullSrcRect = Skia.XYWHRect(0, 0, imgW, imgH);
  const contain = computeContainDestRect(imgW, imgH, PHOTO_FRAME_RECT);
  const containRect = Skia.XYWHRect(
    contain.x,
    contain.y,
    contain.width,
    contain.height,
  );
  const dropBlur = Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 18, true);
  let bleedBlur: SkImageFilter | null = null;
  try {
    bleedBlur = Skia.ImageFilter.MakeBlur(20, 20, TileMode.Clamp);
  } catch {
    bleedBlur = null;
  }

  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(0, 0, 0, 0.88)"));
    if (dropBlur) paint.setMaskFilter(dropBlur);
    canvas.drawRRect(frameRRect, paint);
    paint.setMaskFilter(null);

    canvas.save();
    canvas.clipRRect(frameRRect, ClipOp.Intersect, true);

    // 1. Atmospheric blurred dark-bleed backdrop filling letterbox/pillarbox space
    paint.reset();
    paint.setAntiAlias(true);
    if (bleedBlur) paint.setImageFilter(bleedBlur);
    canvas.drawImageRectOptions(
      photoImage,
      coverSrcRect,
      frameRect,
      FilterMode.Linear,
      MipmapMode.None,
      paint,
    );
    paint.setImageFilter(null);

    paint.reset();
    paint.setColor(Skia.Color("rgba(6, 1, 3, 0.78)"));
    canvas.drawRect(frameRect, paint);

    // 2. Full uncropped evidence photo (0% top/bottom/side loss)
    paint.reset();
    paint.setAntiAlias(true);
    canvas.drawImageRectOptions(
      photoImage,
      fullSrcRect,
      containRect,
      FilterMode.Linear,
      MipmapMode.None,
      paint,
    );

    paint.reset();
    paint.setAntiAlias(true);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(1.4);
    paint.setColor(Skia.Color("rgba(220, 28, 28, 0.42)"));
    canvas.drawRect(containRect, paint);

    // 3. Light CRT scanlines so dark silhouettes remain clearly legible
    paint.reset();
    paint.setColor(Skia.Color("rgba(0, 0, 0, 0.07)"));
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

    const innerVignette = Skia.Shader.MakeRadialGradient(
      Skia.Point(
        PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width * 0.5,
        PHOTO_FRAME_RECT.y + PHOTO_FRAME_RECT.height * 0.5,
      ),
      PHOTO_FRAME_RECT.width * 0.72,
      [Skia.Color("transparent"), Skia.Color("rgba(5, 0, 2, 0.56)")],
      [0.62, 1],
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

    drawHorrorPhotoOverlays(
      canvas,
      paint,
      diagnosticLabel,
      sealCode,
      tagFont,
      stampFont,
    );

    canvas.restore();

    paint.reset();
    paint.setAntiAlias(true);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(2.6);
    paint.setColor(Skia.Color("rgba(220, 28, 28, 0.85)"));
    canvas.drawRRect(frameRRect, paint);
  } finally {
    paint.setImageFilter(null);
    paint.setMaskFilter(null);
    bleedBlur?.dispose();
    dropBlur?.dispose();
    containRect.dispose();
    fullSrcRect.dispose();
    coverSrcRect.dispose();
    frameRect.dispose();
  }
}
