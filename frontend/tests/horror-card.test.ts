import type { SkCanvas, SkImage, SkTypeface } from "@shopify/react-native-skia";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import type {
  HorrorCardAssets,
  HorrorCardRenderInput,
  HorrorCardTypefaces,
} from "../src/services/horror-card/horrorCardTypes.ts";
import type { ParanormalReport } from "../src/types/paranormal.ts";
import {
  ImageFormat,
  loadAssetSkImage,
  loadSkiaModule,
  Skia,
} from "./helpers/skiaTestLoader.ts";

const { exports: cardTypes } = loadSkiaModule<{
  HORROR_CARD_WIDTH: number;
  HORROR_CARD_HEIGHT: number;
  PHOTO_FRAME_RECT: { x: number; y: number; width: number; height: number };
}>(new URL("../src/services/horror-card/horrorCardTypes.ts", import.meta.url));

const { exports: textUtils } = loadSkiaModule<{
  wrapTextToLines: (
    font: unknown,
    text: string,
    maxWidth: number,
    maxLines: number,
  ) => string[];
  truncateToWidth: (font: unknown, text: string, maxWidth: number) => string;
}>(
  new URL(
    "../src/services/horror-card/horrorCardTextUtils.ts",
    import.meta.url,
  ),
);

const { exports: cardRenderer } = loadSkiaModule<{
  drawHorrorEvidenceCard: (
    canvas: SkCanvas,
    photoImage: SkImage,
    input: HorrorCardRenderInput,
    assets?: HorrorCardAssets,
    typefaces?: HorrorCardTypefaces,
  ) => void;
}>(
  new URL("../src/services/horror-card/horrorCardRenderer.ts", import.meta.url),
);

function loadFontTypeface(relativeUrl: string): SkTypeface {
  const bytes = new Uint8Array(
    readFileSync(new URL(relativeUrl, import.meta.url)),
  );
  const data = Skia.Data.fromBytes(bytes);
  const tf = Skia.Typeface.MakeFreeTypeFaceFromData(data);
  data.dispose();
  assert.ok(tf, `Failed to load typeface ${relativeUrl}`);
  return tf;
}

function createSamplePhoto(width: number, height: number): SkImage {
  const surface = Skia.Surface.Make(width, height);
  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  paint.setColor(Skia.Color("#14191f"));
  canvas.drawRect(Skia.XYWHRect(0, 0, width, height), paint);
  paint.setColor(Skia.Color("#2e3c48"));
  canvas.drawOval(
    Skia.XYWHRect(width * 0.18, height * 0.14, width * 0.64, height * 0.56),
    paint,
  );
  paint.setColor(Skia.Color("#b4836e"));
  canvas.drawOval(
    Skia.XYWHRect(width * 0.32, height * 0.22, width * 0.36, height * 0.4),
    paint,
  );
  const img = surface.makeImageSnapshot();
  paint.dispose();
  surface.dispose();
  return img;
}

const sampleReport: ParanormalReport = {
  caseId: "EXP-9F2A-ABISMO",
  filterId: "abismo",
  filterName: "ABISMO",
  intensity: 95,
  threatLevel: "CRÍTICO",
  emfReading: "10.8 mG",
  frequencyHz: "22.4 Hz",
  temperatureDrop: "-7.6 °C",
  anomalyType: "Presencia espectral de clase IV tras el umbral",
  verdict:
    "Se detectó una distorsión electromagnética persistente acompañada de descenso térmico abrupto y eco de baja frecuencia en el cuadro capturado.",
  phaseLabel: "HORA BRUJA · 00:00–04:59",
  checksum: "9F2A84C1D0E7",
};

test("horrorCardTextUtils wraps long Spanish verdicts without overflowing maxLines", () => {
  const tf = loadFontTypeface("../assets/fonts/inter_regular.ttf");
  const font = Skia.Font(tf, 23);
  try {
    const lines = textUtils.wrapTextToLines(font, sampleReport.verdict, 420, 3);
    assert.equal(lines.length, 3);
    assert.ok(
      lines[2].endsWith("…"),
      "Overflowing text must end with ellipsis",
    );

    const single = textUtils.truncateToWidth(font, sampleReport.caseId, 90);
    assert.ok(single.endsWith("…"));
  } finally {
    font.dispose();
    tf.dispose();
  }
});

test("drawHorrorEvidenceCard renders full 1080x1560 dark blood-bordered card with photo and text", () => {
  const typefaces: HorrorCardTypefaces = {
    monoRegular: loadFontTypeface("../assets/fonts/jetbrains_mono_regular.ttf"),
    monoMedium: loadFontTypeface("../assets/fonts/jetbrains_mono_medium.ttf"),
    sansRegular: loadFontTypeface("../assets/fonts/inter_regular.ttf"),
    sansBold: loadFontTypeface("../assets/fonts/inter_bold.ttf"),
  };
  const assets: HorrorCardAssets = {
    topBanner: loadAssetSkImage(
      new URL("../assets/horror-top.png", import.meta.url),
    ),
    bottomBanner: loadAssetSkImage(
      new URL("../assets/horror-bottom.png", import.meta.url),
    ),
    handprint: loadAssetSkImage(
      new URL("../assets/horror-handprint.png", import.meta.url),
    ),
  };
  const photo = createSamplePhoto(720, 960);

  const surface = Skia.Surface.Make(
    cardTypes.HORROR_CARD_WIDTH,
    cardTypes.HORROR_CARD_HEIGHT,
  );
  assert.ok(surface);
  try {
    cardRenderer.drawHorrorEvidenceCard(
      surface.getCanvas(),
      photo,
      { report: sampleReport, filterLabel: "FILTRO · ABISMO · POSEÍDO (95%)" },
      assets,
      typefaces,
    );

    const snapshot = surface.makeImageSnapshot();
    try {
      assert.equal(snapshot.width(), 1080);
      assert.equal(snapshot.height(), 1560);

      const pixels = snapshot.readPixels();
      assert.ok(pixels && pixels.length === 1080 * 1560 * 4);

      // Count dark background pixels, crimson blood/border pixels, and bright text pixels
      let darkPixels = 0;
      let crimsonPixels = 0;
      let brightTextPixels = 0;
      for (let i = 0; i < pixels.length; i += 16) {
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        if (r < 40 && g < 35 && b < 40) darkPixels += 1;
        if (r > 105 && r > g * 2.1 && r > b * 1.9) crimsonPixels += 1;
        if (r > 175 && g > 165 && b > 165) brightTextPixels += 1;
      }

      assert.ok(
        darkPixels > 120_000,
        `Expected dark horror tone, got ${darkPixels}`,
      );
      assert.ok(
        crimsonPixels > 1_200,
        `Expected rich blood & crimson borders, got ${crimsonPixels}`,
      );
      assert.ok(
        brightTextPixels > 2_000,
        `Expected crisp legible typography pixels, got ${brightTextPixels}`,
      );

      // Verify image encoding succeeds cleanly
      const encoded = snapshot.encodeToBytes(ImageFormat.PNG, 100);
      assert.ok(encoded && encoded.length > 50_000);
    } finally {
      snapshot.dispose();
    }
  } finally {
    surface.dispose();
    photo.dispose();
    assets.topBanner?.dispose();
    assets.bottomBanner?.dispose();
    assets.handprint?.dispose();
    typefaces.monoRegular?.dispose();
    typefaces.monoMedium?.dispose();
    typefaces.sansRegular?.dispose();
    typefaces.sansBold?.dispose();
  }
});
