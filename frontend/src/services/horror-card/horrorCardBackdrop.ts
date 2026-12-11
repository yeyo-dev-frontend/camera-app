import {
  BlendMode,
  FilterMode,
  MipmapMode,
  Skia,
  TileMode,
  type SkCanvas,
  type SkImage,
  type SkPaint,
} from "@shopify/react-native-skia";

import { drawOccultSummoningSigil } from "./horrorCardOccultSigil.ts";
import {
  HORROR_CARD_HEIGHT,
  HORROR_CARD_WIDTH,
  type HorrorCardAssets,
} from "./horrorCardTypes.ts";

function drawBannerLayer(
  canvas: SkCanvas,
  paint: SkPaint,
  image: SkImage,
  dstY: number,
  dstH: number,
  alpha: number,
  fadeFromTop: boolean,
): void {
  // Crop out the light gradient tail built into horror-top/bottom PNG assets.
  const imgW = image.width();
  const imgH = image.height();
  const srcY = fadeFromTop ? Math.round(imgH * 0.24) : 0;
  const srcH = Math.round(imgH * 0.76);
  const src = Skia.XYWHRect(0, srcY, imgW, srcH);
  const dst = Skia.XYWHRect(0, dstY, HORROR_CARD_WIDTH, dstH);
  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setAlphaf(alpha);
    canvas.drawImageRectOptions(
      image,
      src,
      dst,
      FilterMode.Linear,
      MipmapMode.None,
      paint,
    );

    const fadeShader = Skia.Shader.MakeLinearGradient(
      Skia.Point(0, dstY),
      Skia.Point(0, dstY + dstH),
      fadeFromTop
        ? [
            Skia.Color("#050204"),
            Skia.Color("rgba(5, 2, 4, 0.35)"),
            Skia.Color("rgba(5, 2, 4, 0.50)"),
          ]
        : [
            Skia.Color("rgba(5, 2, 4, 0.35)"),
            Skia.Color("rgba(5, 2, 4, 0.42)"),
            Skia.Color("#050204"),
          ],
      [0, 0.52, 1],
      TileMode.Clamp,
    );
    if (fadeShader) {
      try {
        paint.reset();
        paint.setShader(fadeShader);
        canvas.drawRect(dst, paint);
      } finally {
        paint.setShader(null);
        fadeShader.dispose();
      }
    }
  } finally {
    src.dispose();
    dst.dispose();
  }
}

export function drawHorrorCardBackdrop(
  canvas: SkCanvas,
  paint: SkPaint,
  assets: HorrorCardAssets,
): void {
  const fullRect = Skia.XYWHRect(0, 0, HORROR_CARD_WIDTH, HORROR_CARD_HEIGHT);
  const bgShader = Skia.Shader.MakeLinearGradient(
    Skia.Point(0, 0),
    Skia.Point(HORROR_CARD_WIDTH, HORROR_CARD_HEIGHT),
    [
      Skia.Color("#060204"),
      Skia.Color("#100206"),
      Skia.Color("#050204"),
      Skia.Color("#0d0205"),
    ],
    [0, 0.34, 0.68, 1],
    TileMode.Clamp,
  );

  try {
    paint.reset();
    if (bgShader) {
      paint.setShader(bgShader);
    } else {
      paint.setColor(Skia.Color("#060204"));
    }
    canvas.drawRect(fullRect, paint);
    paint.setShader(null);

    if (assets.topBanner) {
      drawBannerLayer(canvas, paint, assets.topBanner, 0, 520, 0.44, false);
    }
    if (assets.bottomBanner) {
      drawBannerLayer(
        canvas,
        paint,
        assets.bottomBanner,
        HORROR_CARD_HEIGHT - 540,
        540,
        0.46,
        true,
      );
    }

    // Subtle crimson atmospheric glow behind the evidence photo & cursed sigil
    const glowShader = Skia.Shader.MakeRadialGradient(
      Skia.Point(HORROR_CARD_WIDTH * 0.5, 640),
      720,
      [
        Skia.Color("rgba(155, 8, 20, 0.30)"),
        Skia.Color("rgba(76, 3, 10, 0.14)"),
        Skia.Color("transparent"),
      ],
      [0, 0.58, 1],
      TileMode.Clamp,
    );
    if (glowShader) {
      try {
        paint.reset();
        paint.setShader(glowShader);
        canvas.drawRect(fullRect, paint);
      } finally {
        paint.setShader(null);
        glowShader.dispose();
      }
    }

    // Etched blood-crimson occult summoning sigils in the abyssal background
    drawOccultSummoningSigil(canvas, paint);

    // Ghosted bloody handprint watermark on the lower-right abyss
    if (assets.handprint) {
      const hw = 310;
      const hh = Math.round(
        (hw * assets.handprint.height()) /
          Math.max(1, assets.handprint.width()),
      );
      const src = Skia.XYWHRect(
        0,
        0,
        assets.handprint.width(),
        assets.handprint.height(),
      );
      const dst = Skia.XYWHRect(HORROR_CARD_WIDTH - hw + 28, 1020, hw, hh);
      try {
        paint.reset();
        paint.setAntiAlias(true);
        paint.setBlendMode(BlendMode.Multiply);
        paint.setAlphaf(0.32);
        canvas.drawImageRectOptions(
          assets.handprint,
          src,
          dst,
          FilterMode.Linear,
          MipmapMode.None,
          paint,
        );
      } finally {
        src.dispose();
        dst.dispose();
      }
    }

    // Subtle analog horror grain across the whole card
    try {
      const noiseShader = Skia.Shader.MakeFractalNoise(0.55, 0.55, 2, 19, 0, 0);
      if (noiseShader) {
        const grainCf = Skia.ColorFilter.MakeMatrix([
          0.33, 0.33, 0.33, 0, 0, 0.33, 0.33, 0.33, 0, 0, 0.33, 0.33, 0.33, 0,
          0, 0, 0, 0, 0.08, 0,
        ]);
        try {
          paint.reset();
          paint.setShader(noiseShader);
          paint.setBlendMode(BlendMode.Overlay);
          paint.setColorFilter(grainCf);
          canvas.drawRect(fullRect, paint);
        } finally {
          paint.setColorFilter(null);
          paint.setShader(null);
          grainCf.dispose();
          noiseShader.dispose();
        }
      }
    } catch {}

    // Heavy peripheral shadow vignette
    const vignette = Skia.Shader.MakeRadialGradient(
      Skia.Point(HORROR_CARD_WIDTH * 0.5, HORROR_CARD_HEIGHT * 0.5),
      HORROR_CARD_HEIGHT * 0.66,
      [Skia.Color("transparent"), Skia.Color("rgba(0, 0, 0, 0.72)")],
      [0.58, 1],
      TileMode.Clamp,
    );
    if (vignette) {
      try {
        paint.reset();
        paint.setShader(vignette);
        canvas.drawRect(fullRect, paint);
      } finally {
        paint.setShader(null);
        vignette.dispose();
      }
    }
  } finally {
    bgShader?.dispose();
    fullRect.dispose();
  }
}
