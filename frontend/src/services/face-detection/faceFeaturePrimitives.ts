import {
  BlendMode,
  BlurStyle,
  Skia,
  TileMode,
  type SkCanvas,
  type SkHostRect,
  type SkPaint,
} from "@shopify/react-native-skia";

import type { NormalizedPoint } from "../../types/faceDetection";

export function drawFeatheredPolygon(
  canvas: SkCanvas,
  paint: SkPaint,
  points: readonly NormalizedPoint[],
  outW: number,
  outH: number,
  color: string,
  blurSigma: number,
  blendMode?: BlendMode,
): void {
  "worklet";
  if (points.length < 3) return;
  const resolvedBlendMode = blendMode ?? BlendMode.SrcOver;
  const builder = Skia.PathBuilder.Make();
  builder.moveTo(points[0].x * outW, points[0].y * outH);
  for (let i = 1; i < points.length; i++) {
    builder.lineTo(points[i].x * outW, points[i].y * outH);
  }
  builder.close();
  const path = builder.detach();
  const blur =
    blurSigma > 0.5
      ? Skia.MaskFilter.MakeBlur(BlurStyle.Normal, blurSigma, true)
      : null;
  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setBlendMode(resolvedBlendMode);
    paint.setColor(Skia.Color(color));
    if (blur) paint.setMaskFilter(blur);
    canvas.drawPath(path, paint);
  } finally {
    paint.setMaskFilter(null);
    blur?.dispose();
    path.dispose();
    builder.dispose();
  }
}

export function drawAlmondEyeFill(
  canvas: SkCanvas,
  paint: SkPaint,
  rect: SkHostRect,
  ex: number,
  ey: number,
  rx: number,
  ry: number,
  angleDeg: number,
  color: string,
  blurSigma: number,
  blendMode?: BlendMode,
): void {
  "worklet";
  const resolvedBlendMode = blendMode ?? BlendMode.SrcOver;
  const blur =
    blurSigma > 0.5
      ? Skia.MaskFilter.MakeBlur(BlurStyle.Normal, blurSigma, true)
      : null;
  try {
    canvas.save();
    canvas.translate(ex, ey);
    canvas.rotate(angleDeg, 0, 0);
    paint.reset();
    paint.setAntiAlias(true);
    paint.setBlendMode(resolvedBlendMode);
    paint.setColor(Skia.Color(color));
    if (blur) paint.setMaskFilter(blur);
    rect.setXYWH(-rx, -ry, rx * 2, ry * 2);
    canvas.drawOval(rect, paint);
    canvas.restore();
  } finally {
    paint.setMaskFilter(null);
    blur?.dispose();
  }
}

export function drawRadialGradientDisc(
  canvas: SkCanvas,
  paint: SkPaint,
  rect: SkHostRect,
  cx: number,
  cy: number,
  radius: number,
  colors: readonly string[],
  stops: number[],
  blendMode?: BlendMode,
): void {
  "worklet";
  const resolvedBlendMode = blendMode ?? BlendMode.SrcOver;
  const skColors = colors.map((c) => Skia.Color(c));
  const shader = Skia.Shader.MakeRadialGradient(
    Skia.Point(cx, cy),
    radius,
    skColors,
    stops,
    TileMode.Clamp,
  );
  if (!shader) return;
  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setBlendMode(resolvedBlendMode);
    paint.setShader(shader);
    rect.setXYWH(cx - radius, cy - radius, radius * 2, radius * 2);
    canvas.drawRect(rect, paint);
  } finally {
    paint.setShader(null);
    shader.dispose();
  }
}
