import {
  FilterMode,
  MipmapMode,
  Skia,
  type SkCanvas,
  type SkImage,
  type SkPaint,
  type SkRect,
} from "@shopify/react-native-skia";

import type { FrameGeometry } from "../../types/filters";

export function drawOrientedImage(
  canvas: SkCanvas,
  skImage: SkImage,
  srcRect: SkRect,
  targetRect: SkRect,
  paint: SkPaint,
  source: FrameGeometry | null,
): void {
  "worklet";
  if (!source) {
    canvas.drawImageRectOptions(
      skImage,
      srcRect,
      targetRect,
      FilterMode.Linear,
      MipmapMode.None,
      paint,
    );
    return;
  }
  canvas.save();
  canvas.translate(
    targetRect.x + targetRect.width / 2,
    targetRect.y + targetRect.height / 2,
  );
  canvas.scale(
    (targetRect.width / source.width) * (source.mirrored ? -1 : 1),
    targetRect.height / source.height,
  );
  canvas.rotate(source.rotation, 0, 0);
  canvas.translate(-srcRect.width / 2, -srcRect.height / 2);
  canvas.drawImageRectOptions(
    skImage,
    srcRect,
    srcRect,
    FilterMode.Linear,
    MipmapMode.None,
    paint,
  );
  canvas.restore();
}

export function drawFilteredBaseImage(
  canvas: SkCanvas,
  skImage: SkImage,
  srcRect: SkRect,
  dstRect: SkRect,
  paint: SkPaint,
  colorMatrix: number[],
  passthrough: boolean,
  source: FrameGeometry | null,
  renderBaseImage?: (paint: SkPaint) => boolean,
): void {
  "worklet";
  const baseCf = passthrough ? null : Skia.ColorFilter.MakeMatrix(colorMatrix);
  try {
    if (baseCf) paint.setColorFilter(baseCf);
    const customBaseDrawn = renderBaseImage ? renderBaseImage(paint) : false;
    if (!customBaseDrawn) {
      drawOrientedImage(canvas, skImage, srcRect, dstRect, paint, source);
    }
  } finally {
    paint.setShader(null);
    paint.setColorFilter(null);
    baseCf?.dispose();
  }
}
