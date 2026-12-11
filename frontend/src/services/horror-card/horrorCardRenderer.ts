import {
  FontEdging,
  Skia,
  type SkCanvas,
  type SkFont,
  type SkImage,
  type SkTypeface,
} from "@shopify/react-native-skia";

import { drawHorrorCardBackdrop } from "./horrorCardBackdrop.ts";
import { drawHorrorCardBordersAndBlood } from "./horrorCardBordersAndBlood.ts";
import { drawHorrorDossierVerdictAndFooter } from "./horrorCardDossierBody.ts";
import { drawHorrorCardHeader, type DossierFonts } from "./horrorCardHeader.ts";
import { drawHorrorPhotoFrame } from "./horrorCardPhotoFrame.ts";
import { drawHorrorTelemetryStrip } from "./horrorCardTelemetry.ts";
import { formatDiagnosticSensorTag } from "./horrorCardTextUtils.ts";
import type {
  HorrorCardAssets,
  HorrorCardRenderInput,
  HorrorCardTypefaces,
} from "./horrorCardTypes.ts";

function makeCardFont(typeface: SkTypeface | null, size: number): SkFont {
  const font = typeface
    ? Skia.Font(typeface, size)
    : Skia.Font(undefined, size);
  font.setEdging(FontEdging.AntiAlias);
  font.setSubpixel(true);
  return font;
}

export function drawHorrorEvidenceCard(
  canvas: SkCanvas,
  photoImage: SkImage,
  input: HorrorCardRenderInput,
  assets: HorrorCardAssets = {},
  typefaces: HorrorCardTypefaces = {
    monoRegular: null,
    monoMedium: null,
    sansRegular: null,
    sansBold: null,
  },
): void {
  const { report } = input;
  const monoBold = typefaces.monoMedium ?? typefaces.monoRegular;
  const monoReg = typefaces.monoRegular ?? typefaces.monoMedium;
  const sansBold = typefaces.sansBold ?? monoBold;
  const sansReg = typefaces.sansRegular ?? monoReg;

  const paint = Skia.Paint();
  const fonts: DossierFonts = {
    eyebrow: makeCardFont(monoBold, 17),
    caseId: makeCardFont(monoBold, 34),
    subtitle: makeCardFont(monoReg, 17),
    badge: makeCardFont(monoBold, 19),
    metricLabel: makeCardFont(monoReg, 16),
    metricValue: makeCardFont(monoBold, 31),
    anomaly: makeCardFont(sansBold, 28),
    verdict: makeCardFont(sansReg, 23),
    footer: makeCardFont(monoReg, 16),
  };
  const tagFont = makeCardFont(monoBold, 18);
  const stampFont = makeCardFont(monoBold, 22);

  try {
    const diagnosticTag =
      input.filterLabel ||
      formatDiagnosticSensorTag(report.threatLevel, report.checksum);
    const sealCode = `SIGIL-${report.checksum.slice(0, 6)}`;

    drawHorrorCardBackdrop(canvas, paint, assets);
    drawHorrorCardHeader(canvas, paint, report, fonts);
    drawHorrorPhotoFrame(
      canvas,
      paint,
      photoImage,
      diagnosticTag,
      sealCode,
      tagFont,
      stampFont,
    );
    drawHorrorTelemetryStrip(canvas, paint, report, fonts);
    drawHorrorDossierVerdictAndFooter(canvas, paint, report, fonts);
    drawHorrorCardBordersAndBlood(canvas, paint);
  } finally {
    paint.dispose();
    tagFont.dispose();
    stampFont.dispose();
    Object.values(fonts).forEach((font) => font.dispose());
  }
}
