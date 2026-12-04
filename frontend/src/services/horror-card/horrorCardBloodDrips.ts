import {
  BlurStyle,
  PaintStyle,
  Skia,
  StrokeCap,
  TileMode,
  type SkCanvas,
  type SkPaint,
} from "@shopify/react-native-skia";

import { CARD_MARGIN, PHOTO_FRAME_RECT } from "./horrorCardTypes.ts";

export interface BloodDripSpec {
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly width: number;
}

export interface BloodSplatterSpec {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly alpha: number;
}

const TOP_BORDER_BLOOD_DRIPS: readonly BloodDripSpec[] = [
  { x: 52, y: CARD_MARGIN, length: 98, width: 14 },
  { x: 70, y: CARD_MARGIN, length: 42, width: 9 },
  { x: 108, y: CARD_MARGIN, length: 30, width: 8 },
  { x: 468, y: CARD_MARGIN, length: 46, width: 10 },
  { x: 488, y: CARD_MARGIN, length: 26, width: 7 },
  { x: 604, y: CARD_MARGIN, length: 34, width: 8 },
  { x: 1018, y: CARD_MARGIN, length: 122, width: 15 },
  { x: 1034, y: CARD_MARGIN, length: 68, width: 10 },
];

const PHOTO_FRAME_BLOOD_DRIPS: readonly BloodDripSpec[] = [
  { x: PHOTO_FRAME_RECT.x + 26, y: PHOTO_FRAME_RECT.y, length: 112, width: 13 },
  { x: PHOTO_FRAME_RECT.x + 46, y: PHOTO_FRAME_RECT.y, length: 62, width: 9 },
  { x: PHOTO_FRAME_RECT.x + 68, y: PHOTO_FRAME_RECT.y, length: 34, width: 7 },
  {
    x: PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width - 54,
    y: PHOTO_FRAME_RECT.y,
    length: 44,
    width: 8,
  },
  {
    x: PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width - 28,
    y: PHOTO_FRAME_RECT.y,
    length: 124,
    width: 14,
  },
  {
    x: PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width - 12,
    y: PHOTO_FRAME_RECT.y,
    length: 66,
    width: 9,
  },
  {
    x: PHOTO_FRAME_RECT.x + 114,
    y: PHOTO_FRAME_RECT.y + PHOTO_FRAME_RECT.height,
    length: 26,
    width: 7,
  },
  {
    x: PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width - 88,
    y: PHOTO_FRAME_RECT.y + PHOTO_FRAME_RECT.height,
    length: 34,
    width: 8,
  },
];

const BLOOD_SPLATTERS: readonly BloodSplatterSpec[] = [
  { x: 48, y: 142, r: 5.5, alpha: 0.78 },
  { x: 64, y: 162, r: 3.2, alpha: 0.65 },
  { x: 38, y: 176, r: 2.5, alpha: 0.55 },
  { x: 1018, y: 166, r: 6.2, alpha: 0.8 },
  { x: 1034, y: 186, r: 3.4, alpha: 0.65 },
  { x: 996, y: 194, r: 2.6, alpha: 0.58 },
  { x: 64, y: 974, r: 6.8, alpha: 0.72 },
  { x: 52, y: 992, r: 3.5, alpha: 0.62 },
  { x: 1022, y: 968, r: 7.4, alpha: 0.74 },
  { x: 1036, y: 994, r: 3.8, alpha: 0.58 },
  { x: 56, y: 1492, r: 5.2, alpha: 0.68 },
  { x: 74, y: 1510, r: 2.8, alpha: 0.55 },
  { x: 1018, y: 1484, r: 6.4, alpha: 0.72 },
  { x: 1002, y: 1508, r: 3.1, alpha: 0.55 },
];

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
  x: number,
  y: number,
  width: number,
  thickness: number,
): void {
  const rect = Skia.XYWHRect(x, y - 1, width, thickness);
  const shader = Skia.Shader.MakeLinearGradient(
    Skia.Point(x, y),
    Skia.Point(x + width, y),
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
  drawBloodPoolStrip(canvas, paint, 40, CARD_MARGIN, 110, 7);
  drawBloodPoolStrip(canvas, paint, 930, CARD_MARGIN, 112, 7);
  drawBloodPoolStrip(
    canvas,
    paint,
    PHOTO_FRAME_RECT.x + 8,
    PHOTO_FRAME_RECT.y,
    100,
    6,
  );
  drawBloodPoolStrip(
    canvas,
    paint,
    PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width - 108,
    PHOTO_FRAME_RECT.y,
    100,
    6,
  );

  for (let i = 0; i < TOP_BORDER_BLOOD_DRIPS.length; i += 1) {
    drawOrganicBloodDrip(canvas, paint, TOP_BORDER_BLOOD_DRIPS[i]);
  }
  for (let i = 0; i < PHOTO_FRAME_BLOOD_DRIPS.length; i += 1) {
    drawOrganicBloodDrip(canvas, paint, PHOTO_FRAME_BLOOD_DRIPS[i]);
  }

  for (let i = 0; i < BLOOD_SPLATTERS.length; i += 1) {
    const s = BLOOD_SPLATTERS[i];
    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color(`rgba(138, 10, 20, ${s.alpha.toFixed(2)})`));
    canvas.drawCircle(s.x, s.y, s.r, paint);
    paint.setColor(
      Skia.Color(`rgba(255, 118, 128, ${(s.alpha * 0.45).toFixed(2)})`),
    );
    canvas.drawCircle(s.x - s.r * 0.28, s.y - s.r * 0.28, s.r * 0.28, paint);
  }
}
