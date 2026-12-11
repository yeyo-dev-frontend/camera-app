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
  formatDiagnosticSensorTag: (
    threatLevel?: string,
    checksum?: string,
  ) => string;
  formatHorrorFilterTag: (
    filterName: string,
    intensityPct: number,
    filterId?: string,
  ) => string;
}>(
  new URL(
    "../src/services/horror-card/horrorCardTextUtils.ts",
    import.meta.url,
  ),
);

const { exports: photoFrameMod } = loadSkiaModule<{
  computeContainDestRect: (
    imgW: number,
    imgH: number,
    frame?: { x: number; y: number; width: number; height: number },
  ) => { x: number; y: number; width: number; height: number };
}>(
  new URL(
    "../src/services/horror-card/horrorCardPhotoFrame.ts",
    import.meta.url,
  ),
);

const { exports: entityDrawMod } = loadSkiaModule<{
  drawParanormalEntity: (
    canvas: SkCanvas,
    entityImage: SkImage,
    placement: {
      entityId: "ceiling_crawler";
      shotFraming: "scene";
      side: "top";
      x: number;
      y: number;
      width: number;
      height: number;
      flipX: boolean;
      rotationDeg: number;
      opacity: number;
      blurSigma: number;
    },
  ) => void;
}>(
  new URL(
    "../src/services/paranormal-entities/drawParanormalEntity.ts",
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
  anomalyType: "Silueta inclinada detrás de tu hombro izquierdo",
  verdict:
    "No usaste ningún filtro… alguien inclinó la cabeza detrás de tu hombro izquierdo en el instante exacto del disparo, demasiado cerca para que no lo sintieras.",
  whisper: "«No mires detrás de ti… ya salió de la foto.»",
  phaseLabel: "03:00 · HORA MALDITA",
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

    assert.equal(
      textUtils.formatDiagnosticSensorTag("CRÍTICO", "9F2A84C1D0E7"),
      "ANOMALÍA ÓPTICA · CLASE IV · #9F2A",
    );
    assert.equal(
      textUtils.formatHorrorFilterTag("NOIR 100%", 100, "noir"),
      "ANOMALÍA ÓPTICA · CLASE IV",
    );
    assert.equal(
      textUtils.formatHorrorFilterTag("ORIGINAL", 0, "original"),
      "REGISTRO ÓPTICO · LENTE LIMPIO",
    );
    assert.ok(
      !textUtils
        .formatHorrorFilterTag("NOIR · POSEÍDO", 95, "noir")
        .includes("FILTRO"),
    );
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
      { report: sampleReport },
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

test("Horror Card preserves 100% of top ceiling_crawler silhouette on 3:4 portrait photos without cropping", () => {
  // Verify contain fit across portrait, square, and panoramic ratios
  for (const [w, h] of [
    [1080, 1920],
    [1536, 2048],
    [1080, 1080],
    [1920, 1080],
  ] as const) {
    const rect = photoFrameMod.computeContainDestRect(w, h);
    assert.ok(rect.x >= cardTypes.PHOTO_FRAME_RECT.x);
    assert.ok(rect.y >= cardTypes.PHOTO_FRAME_RECT.y);
    assert.ok(
      rect.x + rect.width <=
        cardTypes.PHOTO_FRAME_RECT.x + cardTypes.PHOTO_FRAME_RECT.width,
    );
    assert.ok(
      rect.y + rect.height <=
        cardTypes.PHOTO_FRAME_RECT.y + cardTypes.PHOTO_FRAME_RECT.height,
    );
    assert.ok(Math.abs(rect.width / rect.height - w / h) < 0.01);
  }

  // Build two 3:4 portrait photos: one clean bright wall, one with ceiling_crawler at y=0
  const crawlerAsset = loadAssetSkImage(
    new URL("../assets/entities/entity-ceiling-crawler.png", import.meta.url),
  );
  const makePortrait = (withCrawler: boolean): SkImage => {
    const s = Skia.Surface.Make(720, 960);
    assert.ok(s);
    const c = s.getCanvas();
    const p = Skia.Paint();
    p.setColor(Skia.Color("#dcdce0"));
    c.drawRect(Skia.XYWHRect(0, 0, 720, 960), p);
    if (withCrawler) {
      entityDrawMod.drawParanormalEntity(c, crawlerAsset, {
        entityId: "ceiling_crawler",
        shotFraming: "scene",
        side: "top",
        x: 340,
        y: 0,
        width: 320,
        height: 320,
        flipX: false,
        rotationDeg: 0,
        opacity: 0.72,
        blurSigma: 1.9,
      });
    }
    const snap = s.makeImageSnapshot();
    p.dispose();
    s.dispose();
    return snap;
  };

  const renderCardPixels = (img: SkImage): Uint8Array => {
    const cardSurf = Skia.Surface.Make(
      cardTypes.HORROR_CARD_WIDTH,
      cardTypes.HORROR_CARD_HEIGHT,
    );
    assert.ok(cardSurf);
    cardRenderer.drawHorrorEvidenceCard(cardSurf.getCanvas(), img, {
      report: {
        ...sampleReport,
        filterId: "noir",
        filterName: "NOIR 100%",
        intensity: 100,
      },
    });
    const snap = cardSurf.makeImageSnapshot();
    const px = snap.readPixels() as Uint8Array;
    snap.dispose();
    cardSurf.dispose();
    return px;
  };

  const cleanPhoto = makePortrait(false);
  const crawlerPhoto = makePortrait(true);
  try {
    const cleanPx = renderCardPixels(cleanPhoto);
    const crawlerPx = renderCardPixels(crawlerPhoto);
    const contain = photoFrameMod.computeContainDestRect(720, 960);

    // Inspect top 28% of the rendered contain area inside the card where ceiling_crawler hangs
    let darkenedTopCardPixels = 0;
    const scanTopEnd = contain.y + Math.round(contain.height * 0.28);
    for (let y = contain.y + 4; y < scanTopEnd; y += 3) {
      for (let x = contain.x + 10; x < contain.x + contain.width - 10; x += 3) {
        const off = (y * cardTypes.HORROR_CARD_WIDTH + x) * 4;
        if (cleanPx[off] - crawlerPx[off] > 45) {
          darkenedTopCardPixels += 1;
        }
      }
    }
    assert.ok(
      darkenedTopCardPixels > 450,
      `Expected ceiling_crawler clearly visible at top of card, got only ${darkenedTopCardPixels} darkened pixels`,
    );
  } finally {
    cleanPhoto.dispose();
    crawlerPhoto.dispose();
    crawlerAsset.dispose();
  }
});
