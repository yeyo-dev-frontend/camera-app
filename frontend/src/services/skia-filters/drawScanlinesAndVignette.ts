import {
  Skia,
  TileMode,
  type SkCanvas,
  type SkHostRect,
  type SkPaint,
  type SkShader,
} from "@shopify/react-native-skia";

import type { ResolvedFilter } from "../../types/filters";

export function drawScanlines(
  canvas: SkCanvas,
  drawRect: SkHostRect,
  paint: SkPaint,
  outW: number,
  outH: number,
  filter: ResolvedFilter,
): void {
  "worklet";
  if (!filter.scanlines) return;
  const step = Math.max(4, Math.round(outH / 260));
  const thickness = Math.max(1, Math.round(step * 0.42));
  paint.setColor(
    Skia.Color(
      filter.scanlineColor ?? `rgba(0, 0, 0, ${filter.scanlineOpacity})`,
    ),
  );
  for (let y = 0; y < outH; y += step) {
    drawRect.setXYWH(0, y, outW, thickness);
    canvas.drawRect(drawRect, paint);
  }
}

function drawGradientStrip(
  canvas: SkCanvas,
  drawRect: SkHostRect,
  paint: SkPaint,
  shader: SkShader | null,
  x: number,
  w: number,
  outH: number,
): void {
  "worklet";
  if (!shader) return;
  try {
    paint.setShader(shader);
    drawRect.setXYWH(x, 0, w, outH);
    canvas.drawRect(drawRect, paint);
  } finally {
    paint.setShader(null);
    shader.dispose();
  }
}

export function drawEdgeAndVignette(
  canvas: SkCanvas,
  drawRect: SkHostRect,
  paint: SkPaint,
  outW: number,
  outH: number,
  filter: ResolvedFilter,
): void {
  "worklet";
  const clear = Skia.Color("transparent");
  const midY = outH * 0.5;
  if (filter.edgeColors?.length === 3) {
    const leftW = Math.round(outW * 0.1);
    const rightW = Math.round(outW * 0.11);
    drawGradientStrip(
      canvas,
      drawRect,
      paint,
      Skia.Shader.MakeLinearGradient(
        Skia.Point(0, midY),
        Skia.Point(leftW, midY),
        [Skia.Color(filter.edgeColors[0]), clear],
        [0, 1],
        TileMode.Clamp,
      ),
      0,
      leftW,
      outH,
    );
    drawGradientStrip(
      canvas,
      drawRect,
      paint,
      Skia.Shader.MakeLinearGradient(
        Skia.Point(outW - rightW, midY),
        Skia.Point(outW, midY),
        [clear, Skia.Color(filter.edgeColors[2])],
        [0, 1],
        TileMode.Clamp,
      ),
      outW - rightW,
      rightW,
      outH,
    );
  }
  drawGradientStrip(
    canvas,
    drawRect,
    paint,
    Skia.Shader.MakeRadialGradient(
      Skia.Point(outW * 0.5, midY),
      Math.max(outW, outH) * 0.78,
      [clear, Skia.Color(filter.vignetteColor)],
      [0.58, 1],
      TileMode.Clamp,
    ),
    0,
    outW,
    outH,
  );
}
