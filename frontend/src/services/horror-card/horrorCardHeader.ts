import {
  BlurStyle,
  PaintStyle,
  Skia,
  type SkCanvas,
  type SkFont,
  type SkPaint,
} from "@shopify/react-native-skia";

import type { ParanormalReport } from "../../types/paranormal";
import { measureTextWidth, truncateToWidth } from "./horrorCardTextUtils.ts";
import {
  CARD_CONTENT_WIDTH,
  CARD_CONTENT_X,
  resolveCardThreatPalette,
} from "./horrorCardTypes.ts";

export interface DossierFonts {
  readonly eyebrow: SkFont;
  readonly caseId: SkFont;
  readonly subtitle: SkFont;
  readonly badge: SkFont;
  readonly metricLabel: SkFont;
  readonly metricValue: SkFont;
  readonly anomaly: SkFont;
  readonly verdict: SkFont;
  readonly footer: SkFont;
}

export function drawHorrorCardHeader(
  canvas: SkCanvas,
  paint: SkPaint,
  report: ParanormalReport,
  fonts: DossierFonts,
): void {
  const threat = resolveCardThreatPalette(report.threatLevel);
  const rightEdge = CARD_CONTENT_X + CARD_CONTENT_WIDTH;

  const dotBlur = Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 6, true);
  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(255, 43, 43, 0.72)"));
    if (dotBlur) paint.setMaskFilter(dotBlur);
    canvas.drawCircle(CARD_CONTENT_X + 8, 84, 7.5, paint);
    paint.setMaskFilter(null);
    paint.setColor(Skia.Color("#ff3b47"));
    canvas.drawCircle(CARD_CONTENT_X + 8, 84, 5.2, paint);
  } finally {
    paint.setMaskFilter(null);
    dotBlur?.dispose();
  }

  paint.reset();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color("#ff525e"));
  canvas.drawText(
    "DIAGNÓSTICO PARANORMAL · EXPEDIENTE MALDITO",
    CARD_CONTENT_X + 24,
    90,
    paint,
    fonts.eyebrow,
  );

  const badgeText = `RIESGO ${report.threatLevel}`;
  const badgeTextW = measureTextWidth(fonts.badge, badgeText);
  const badgeW = Math.min(340, badgeTextW + 40);
  const badgeH = 48;
  const badgeX = rightEdge - badgeW;
  const badgeY = 74;
  const badgeRect = Skia.XYWHRect(badgeX, badgeY, badgeW, badgeH);
  const badgeRRect = Skia.RRectXY(badgeRect, 5, 5);
  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color(threat.fill));
    canvas.drawRRect(badgeRRect, paint);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(2);
    paint.setColor(Skia.Color(threat.border));
    canvas.drawRRect(badgeRRect, paint);

    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color(threat.text));
    const safeBadge = truncateToWidth(fonts.badge, badgeText, badgeW - 24);
    const w = measureTextWidth(fonts.badge, safeBadge);
    canvas.drawText(
      safeBadge,
      badgeX + (badgeW - w) * 0.5,
      badgeY + 31,
      paint,
      fonts.badge,
    );
  } finally {
    badgeRect.dispose();
  }

  const leftMaxW = Math.max(240, badgeX - CARD_CONTENT_X - 24);
  paint.reset();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color("#f4f4f5"));
  canvas.drawText(
    truncateToWidth(fonts.caseId, report.caseId, leftMaxW),
    CARD_CONTENT_X,
    134,
    paint,
    fonts.caseId,
  );

  const phaseText = report.phaseLabel || "REGISTRO ESPECTRAL ACTIVO";
  paint.setColor(Skia.Color("#a1a1aa"));
  canvas.drawText(
    truncateToWidth(fonts.subtitle, phaseText, leftMaxW),
    CARD_CONTENT_X,
    166,
    paint,
    fonts.subtitle,
  );

  const sealLabel = `SELLO · ${report.checksum.slice(0, 6)}`;
  const sealW = measureTextWidth(fonts.subtitle, sealLabel);
  paint.setColor(Skia.Color("#a1a1aa"));
  canvas.drawText(sealLabel, rightEdge - sealW, 166, paint, fonts.subtitle);

  const segGap = 12;
  const segW = (CARD_CONTENT_WIDTH - segGap * 3) / 4;
  const segRect = Skia.XYWHRect(CARD_CONTENT_X, 184, segW, 8);
  try {
    [1, 2, 3, 4].forEach((segment, i) => {
      const active = segment <= threat.level;
      segRect.setXYWH(CARD_CONTENT_X + i * (segW + segGap), 184, segW, 8);
      paint.reset();
      paint.setAntiAlias(true);
      paint.setColor(
        Skia.Color(active ? threat.bar : "rgba(255, 255, 255, 0.10)"),
      );
      canvas.drawRRect(Skia.RRectXY(segRect, 2, 2), paint);
    });
  } finally {
    segRect.dispose();
  }
}
