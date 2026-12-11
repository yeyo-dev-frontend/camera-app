import {
  BlurStyle,
  PaintStyle,
  Skia,
  StrokeCap,
  TileMode,
  type SkCanvas,
  type SkPaint,
} from "@shopify/react-native-skia";

import {
  BLOOD_POOL_STRIPS,
  BLOOD_SPLATTERS,
  PHOTO_FRAME_BLOOD_DRIPS,
  TOP_BORDER_BLOOD_DRIPS,
  type BloodDripSpec,
  type BloodPoolStripSpec,
} from "./horrorCardBloodSpecs.ts";

function drawOrganicBloodDrip(
  canvas: SkCanvas,
  paint: SkPaint,
  drip: BloodDripSpec,
): void {
  const halfW = drip.width * 0.5;
  const neckW = Math.max(2.2, halfW * 0.44);
  const bulbR = Math.max(3.8, halfW * 0.86);
  const tipY = drip.y + drip.length;
  const bulbCenterY = tipY - bulbR;

  const builder = Skia.PathBuilder.Make();
  builder.moveTo(drip.x - halfW * 1.45, drip.y);
  builder.quadTo(
    drip.x - neckW,
    drip.y + drip.length * 0.16,
    drip.x - neckW * 0.9,
    bulbCenterY - bulbR * 0.6,
  );
  builder.quadTo(
    drip.x - bulbR * 1.12,
    bulbCenterY + bulbR * 0.25,
    drip.x,
    tipY,
  );
  builder.quadTo(
    drip.x + bulbR * 1.12,
    bulbCenterY + bulbR * 0.25,
    drip.x + neckW * 0.9,
    bulbCenterY - bulbR * 0.6,
  );
  builder.quadTo(
    drip.x + neckW,
    drip.y + drip.length * 0.16,
    drip.x + halfW * 1.45,
    drip.y,
  );
  builder.close();
  const path = builder.detach();

  const shadowBlur = Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 4.5, true);
  const gradient = Skia.Shader.MakeLinearGradient(
    Skia.Point(drip.x, drip.y),
    Skia.Point(drip.x, tipY),
    [Skia.Color("#360208"), Skia.Color("#7f0912"), Skia.Color("#b8101c")],
    [0, 0.52, 1],
    TileMode.Clamp,
  );

  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(28, 0, 4, 0.82)"));
    if (shadowBlur) paint.setMaskFilter(shadowBlur);
    canvas.drawPath(path, paint);
    paint.setMaskFilter(null);

    paint.reset();
    paint.setAntiAlias(true);
    if (gradient) {
      paint.setShader(gradient);
    } else {
      paint.setColor(Skia.Color("#8f0b14"));
    }
    canvas.drawPath(path, paint);
    paint.setShader(null);

    paint.reset();
    paint.setAntiAlias(true);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(Math.max(1.4, bulbR * 0.26));
    paint.setStrokeCap(StrokeCap.Round);
    paint.setColor(Skia.Color("rgba(255, 130, 140, 0.55)"));
    canvas.drawLine(
      drip.x - bulbR * 0.26,
      bulbCenterY - bulbR * 0.25,
      drip.x - bulbR * 0.18,
      bulbCenterY + bulbR * 0.32,
      paint,
    );
  } finally {
    paint.setMaskFilter(null);
    paint.setShader(null);
    gradient?.dispose();
    shadowBlur?.dispose();
    path.dispose();
    builder.dispose();
  }
}

function drawBloodPoolStrip(
  canvas: SkCanvas,
  paint: SkPaint,
  strip: BloodPoolStripSpec,
): void {
  const rect = Skia.XYWHRect(
    strip.x,
    strip.y - 1,
    strip.width,
    strip.thickness,
  );
  const shader = Skia.Shader.MakeLinearGradient(
    Skia.Point(strip.x, strip.y),
    Skia.Point(strip.x + strip.width, strip.y),
    [
      Skia.Color("transparent"),
      Skia.Color("#6e060e"),
      Skia.Color("#9e0d18"),
      Skia.Color("#6e060e"),
      Skia.Color("transparent"),
    ],
    [0, 0.16, 0.5, 0.84, 1],
    TileMode.Clamp,
  );
  try {
    paint.reset();
    paint.setAntiAlias(true);
    if (shader) paint.setShader(shader);
    canvas.drawRect(rect, paint);
  } finally {
    paint.setShader(null);
    shader?.dispose();
    rect.dispose();
  }
}

export function drawHorrorBloodOverlays(
  canvas: SkCanvas,
  paint: SkPaint,
): void {
  BLOOD_POOL_STRIPS.forEach((strip) =>
    drawBloodPoolStrip(canvas, paint, strip),
  );
  TOP_BORDER_BLOOD_DRIPS.forEach((drip) =>
    drawOrganicBloodDrip(canvas, paint, drip),
  );
  PHOTO_FRAME_BLOOD_DRIPS.forEach((drip) =>
    drawOrganicBloodDrip(canvas, paint, drip),
  );

  BLOOD_SPLATTERS.forEach((s) => {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color(`rgba(138, 10, 20, ${s.alpha.toFixed(2)})`));
    canvas.drawCircle(s.x, s.y, s.r, paint);
    paint.setColor(
      Skia.Color(`rgba(255, 118, 128, ${(s.alpha * 0.45).toFixed(2)})`),
    );
    canvas.drawCircle(s.x - s.r * 0.28, s.y - s.r * 0.28, s.r * 0.28, paint);
  });
}
