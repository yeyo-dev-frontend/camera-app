import {
  PaintStyle,
  Skia,
  TileMode,
  type SkCanvas,
  type SkPaint,
} from "@shopify/react-native-skia";

import type { ParanormalReport } from "../../types/paranormal";
import type { DossierFonts } from "./horrorCardHeader.ts";
import {
  drawWrappedText,
  measureTextWidth,
  truncateToWidth,
} from "./horrorCardTextUtils.ts";
import {
  CARD_CONTENT_WIDTH,
  CARD_CONTENT_X,
  HORROR_CARD_WIDTH,
  resolveCardThreatPalette,
} from "./horrorCardTypes.ts";

export { drawHorrorCardHeader, type DossierFonts } from "./horrorCardHeader.ts";

export function drawHorrorTelemetryStrip(
  canvas: SkCanvas,
  paint: SkPaint,
  report: ParanormalReport,
  fonts: DossierFonts,
): void {
  const y = 984;
  const h = 116;
  const rect = Skia.XYWHRect(CARD_CONTENT_X, y, CARD_CONTENT_WIDTH, h);
  const rrect = Skia.RRectXY(rect, 6, 6);

  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(11, 4, 6, 0.90)"));
    canvas.drawRRect(rrect, paint);

    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(1.6);
    paint.setColor(Skia.Color("rgba(220, 28, 28, 0.45)"));
    canvas.drawRRect(rrect, paint);

    const cells: readonly {
      readonly label: string;
      readonly value: string;
      readonly color: string;
    }[] = [
      { label: "CAMPO EMF", value: report.emfReading, color: "#ff4d5a" },
      { label: "FRECUENCIA", value: report.frequencyHz, color: "#f4f4f5" },
      { label: "Δ TEMP", value: report.temperatureDrop, color: "#fda4af" },
    ];

    const colW = CARD_CONTENT_WIDTH / 3;
    for (let i = 0; i < cells.length; i += 1) {
      const cell = cells[i];
      const cx = CARD_CONTENT_X + i * colW;
      if (i > 0) {
        paint.reset();
        paint.setColor(Skia.Color("rgba(220, 28, 28, 0.28)"));
        paint.setStrokeWidth(1.2);
        canvas.drawLine(cx, y + 20, cx, y + h - 20, paint);
      }

      paint.reset();
      paint.setAntiAlias(true);
      paint.setColor(Skia.Color("#8e8e98"));
      canvas.drawText(cell.label, cx + 28, y + 42, paint, fonts.metricLabel);

      paint.setColor(Skia.Color(cell.color));
      canvas.drawText(
        truncateToWidth(fonts.metricValue, cell.value, colW - 44),
        cx + 28,
        y + 88,
        paint,
        fonts.metricValue,
      );
    }
  } finally {
    rect.dispose();
  }
}

export function drawHorrorDossierVerdictAndFooter(
  canvas: SkCanvas,
  paint: SkPaint,
  report: ParanormalReport,
  fonts: DossierFonts,
): void {
  const panelY = 1126;
  const panelH = 312;
  const panelRect = Skia.XYWHRect(
    CARD_CONTENT_X,
    panelY,
    CARD_CONTENT_WIDTH,
    panelH,
  );
  const panelRRect = Skia.RRectXY(panelRect, 6, 6);

  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(9, 3, 5, 0.84)"));
    canvas.drawRRect(panelRRect, paint);

    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(1.4);
    paint.setColor(Skia.Color("rgba(220, 28, 28, 0.34)"));
    canvas.drawRRect(panelRRect, paint);

    const innerX = CARD_CONTENT_X + 30;
    const innerW = CARD_CONTENT_WIDTH - 60;

    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("#ef4444"));
    canvas.drawText(
      "ANOMALÍA DETECTADA",
      innerX,
      panelY + 42,
      paint,
      fonts.eyebrow,
    );

    paint.setColor(Skia.Color("#fecaca"));
    const anomalyLines = drawWrappedText(
      canvas,
      fonts.anomaly,
      paint,
      report.anomalyType,
      innerX,
      panelY + 84,
      innerW,
      36,
      2,
    );

    const dividerY = panelY + 84 + anomalyLines * 36 - 10;
    paint.setColor(Skia.Color("rgba(220, 28, 28, 0.28)"));
    paint.setStrokeWidth(1.2);
    canvas.drawLine(innerX, dividerY, innerX + innerW, dividerY, paint);

    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("#d4d4d8"));
    const verdictStartY = dividerY + 38;
    const remainingHeight = panelY + panelH - verdictStartY - 46;
    const maxVerdictLines = Math.max(
      2,
      Math.min(4, Math.floor(remainingHeight / 34) + 1),
    );
    drawWrappedText(
      canvas,
      fonts.verdict,
      paint,
      report.verdict,
      innerX,
      verdictStartY,
      innerW,
      34,
      maxVerdictLines,
    );

    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("rgba(239, 68, 68, 0.55)"));
    canvas.drawText(
      `NIVEL ${resolveCardThreatPalette(report.threatLevel).level} · EVIDENCIA ESPECTRAL VERIFICADA`,
      innerX,
      panelY + panelH - 22,
      paint,
      fonts.footer,
    );

    const ruleY = 1468;
    const ruleShader = Skia.Shader.MakeLinearGradient(
      Skia.Point(CARD_CONTENT_X, ruleY),
      Skia.Point(CARD_CONTENT_X + CARD_CONTENT_WIDTH, ruleY),
      [
        Skia.Color("transparent"),
        Skia.Color("rgba(220, 28, 28, 0.72)"),
        Skia.Color("transparent"),
      ],
      [0, 0.5, 1],
      TileMode.Clamp,
    );
    if (ruleShader) {
      const ruleRect = Skia.XYWHRect(
        CARD_CONTENT_X,
        ruleY,
        CARD_CONTENT_WIDTH,
        2,
      );
      try {
        paint.reset();
        paint.setShader(ruleShader);
        canvas.drawRect(ruleRect, paint);
      } finally {
        paint.setShader(null);
        ruleRect.dispose();
        ruleShader.dispose();
      }
    }

    const midX = HORROR_CARD_WIDTH * 0.5;
    const dBuilder = Skia.PathBuilder.Make();
    dBuilder.moveTo(midX, ruleY - 6);
    dBuilder.lineTo(midX + 6, ruleY + 1);
    dBuilder.lineTo(midX, ruleY + 8);
    dBuilder.lineTo(midX - 6, ruleY + 1);
    dBuilder.close();
    const diamond = dBuilder.detach();
    try {
      paint.reset();
      paint.setAntiAlias(true);
      paint.setColor(Skia.Color("#dc1c1c"));
      canvas.drawPath(diamond, paint);
    } finally {
      diamond.dispose();
      dBuilder.dispose();
    }

    paint.reset();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color("#71717a"));
    canvas.drawText(
      `HASH ${report.checksum}`,
      CARD_CONTENT_X,
      1506,
      paint,
      fonts.footer,
    );

    const brand = "DARK CAMERA · ARCHIVO PARANORMAL";
    const brandW = measureTextWidth(fonts.footer, brand);
    paint.setColor(Skia.Color("#a1a1aa"));
    canvas.drawText(
      brand,
      CARD_CONTENT_X + CARD_CONTENT_WIDTH - brandW,
      1506,
      paint,
      fonts.footer,
    );
  } finally {
    panelRect.dispose();
  }
}
