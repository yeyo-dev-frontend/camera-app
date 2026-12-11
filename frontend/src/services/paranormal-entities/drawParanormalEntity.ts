import {
  BlendMode,
  FilterMode,
  MipmapMode,
  Skia,
  TileMode,
  type SkCanvas,
  type SkImage,
  type SkImageFilter,
  type SkPaint,
} from "@shopify/react-native-skia";

import type { ParanormalEntityPlacement } from "../../types/paranormalEntity";

function drawDarkRoomAmbientMist(
  canvas: SkCanvas,
  paint: SkPaint,
  placement: ParanormalEntityPlacement,
): void {
  const mistAlpha = placement.ambientMistOpacity ?? 0;
  if (mistAlpha <= 0.01 || placement.entityId === "bloody_handprint") return;

  const cx = placement.x + placement.width * 0.5;
  const cy =
    placement.entityId === "ceiling_crawler"
      ? placement.y + placement.height * 0.32
      : placement.y + placement.height * 0.46;
  const radius = Math.max(placement.width, placement.height) * 0.54;
  const mistRect = Skia.XYWHRect(
    cx - radius,
    cy - radius,
    radius * 2,
    radius * 2,
  );
  const mistShader = Skia.Shader.MakeRadialGradient(
    Skia.Point(cx, cy),
    radius,
    [
      Skia.Color(`rgba(214, 222, 234, ${mistAlpha.toFixed(2)})`),
      Skia.Color(`rgba(175, 186, 202, ${(mistAlpha * 0.38).toFixed(2)})`),
      Skia.Color("transparent"),
    ],
    [0, 0.52, 1],
    TileMode.Clamp,
  );
  if (!mistShader) {
    mistRect.dispose();
    return;
  }
  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setBlendMode(BlendMode.Screen);
    paint.setShader(mistShader);
    canvas.drawOval(mistRect, paint);
  } finally {
    paint.setShader(null);
    mistShader.dispose();
    mistRect.dispose();
  }
}

/**
 * Composites a dark horror entity silhouette onto the photo using
 * BlendMode.Multiply (pure #FFFFFF backgrounds dissolve invisibly), with a
 * faint cold-mist separation halo in pitch-black rooms and depth-of-field blur.
 */
export function drawParanormalEntity(
  canvas: SkCanvas,
  entityImage: SkImage | null | undefined,
  placement: ParanormalEntityPlacement,
): void {
  if (!entityImage || placement.width <= 0 || placement.height <= 0) return;

  const paint = Skia.Paint();
  const srcRect = Skia.XYWHRect(
    0,
    0,
    entityImage.width(),
    entityImage.height(),
  );
  const dstRect = Skia.XYWHRect(
    -placement.width * 0.5,
    -placement.height * 0.5,
    placement.width,
    placement.height,
  );
  let blurFilter: SkImageFilter | null = null;
  const scaledSigma =
    placement.blurSigma *
    Math.min(1.35, Math.max(0.75, placement.height / 440));
  if (scaledSigma > 0.4) {
    try {
      blurFilter = Skia.ImageFilter.MakeBlur(
        scaledSigma,
        scaledSigma,
        TileMode.Clamp,
      );
    } catch {
      blurFilter = null;
    }
  }

  try {
    drawDarkRoomAmbientMist(canvas, paint, placement);

    paint.reset();
    paint.setAntiAlias(true);
    if (placement.entityId !== "bloody_handprint") {
      paint.setBlendMode(BlendMode.Multiply);
    }
    paint.setAlphaf(placement.opacity);
    if (blurFilter) {
      paint.setImageFilter(blurFilter);
    }

    canvas.save();
    canvas.translate(
      placement.x + placement.width * 0.5,
      placement.y + placement.height * 0.5,
    );
    if (placement.rotationDeg !== 0) {
      canvas.rotate(placement.rotationDeg, 0, 0);
    }
    if (placement.flipX) {
      canvas.scale(-1, 1);
    }
    canvas.drawImageRectOptions(
      entityImage,
      srcRect,
      dstRect,
      FilterMode.Linear,
      MipmapMode.None,
      paint,
    );
    canvas.restore();
  } finally {
    paint.setImageFilter(null);
    blurFilter?.dispose();
    dstRect.dispose();
    srcRect.dispose();
    paint.dispose();
  }
}
