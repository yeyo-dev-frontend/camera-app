import { Skia, type SkHostRect } from "@shopify/react-native-skia";

import type { DrawPhotoFilterParams } from "../types/filters";
import { drawFilteredBaseImage } from "./skia-filters/drawBaseImage.ts";
import {
  drawChromaticAberration,
  drawFilmGrain,
} from "./skia-filters/drawChromaticAndGrain.ts";
import {
  drawEdgeAndVignette,
  drawScanlines,
} from "./skia-filters/drawScanlinesAndVignette.ts";

export { drawParanormalOverlay } from "./skia-filters/drawParanormalOverlay.ts";

export function drawPhotoFilter({
  canvas,
  skImage,
  srcRect,
  dstRect,
  outW,
  outH,
  filter,
  source = null,
  renderBaseImage,
  onAfterBaseImage,
}: DrawPhotoFilterParams): void {
  "worklet";
  const passthrough = filter.id === "original" || filter.intensity <= 0;
  const paint = Skia.Paint();
  let drawRect: SkHostRect | null = null;
  try {
    drawFilteredBaseImage(
      canvas,
      skImage,
      srcRect,
      dstRect,
      paint,
      filter.colorMatrix,
      passthrough,
      source,
      renderBaseImage,
    );
    if (!passthrough) {
      drawRect = Skia.XYWHRect(0, 0, outW, outH);
      drawChromaticAberration(
        canvas,
        skImage,
        srcRect,
        drawRect,
        paint,
        source,
        outW,
        outH,
        filter,
      );
      paint.reset();
    }
    if (onAfterBaseImage) {
      onAfterBaseImage();
    }
    if (passthrough || !drawRect) {
      return;
    }
    drawFilmGrain(canvas, dstRect, paint, filter);
    paint.reset();
    drawScanlines(canvas, drawRect, paint, outW, outH, filter);
    drawEdgeAndVignette(canvas, drawRect, paint, outW, outH, filter);
  } finally {
    drawRect?.dispose();
    paint.dispose();
  }
}
