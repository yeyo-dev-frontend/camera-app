import {
  PaintStyle,
  Skia,
  type SkCanvas,
  type SkPaint,
} from "@shopify/react-native-skia";

import type { ParanormalReport } from "../../types/paranormal";
import type { DossierFonts } from "./horrorCardHeader.ts";
import { truncateToWidth } from "./horrorCardTextUtils.ts";
import { CARD_CONTENT_WIDTH, CARD_CONTENT_X } from "./horrorCardTypes.ts";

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
    paint.setColor(Skia.Color("rgba(9, 2, 5, 0.86)"));
    canvas.drawRRect(rrect, paint);

    // Ghosted EMF flatline-spike waveform behind telemetry readouts
    const pulseBuilder = Skia.PathBuilder.Make();
    const baseY = y + h * 0.62;
    pulseBuilder.moveTo(CARD_CONTENT_X + 18, baseY);
    pulseBuilder.lineTo(CARD_CONTENT_X + 152, baseY);
    pulseBuilder.lineTo(CARD_CONTENT_X + 172, baseY - 34);
    pulseBuilder.lineTo(CARD_CONTENT_X + 190, baseY + 24);
    pulseBuilder.lineTo(CARD_CONTENT_X + 208, baseY - 48);
    pulseBuilder.lineTo(CARD_CONTENT_X + 226, baseY + 18);
    pulseBuilder.lineTo(CARD_CONTENT_X + 244, baseY);
    pulseBuilder.lineTo(CARD_CONTENT_X + CARD_CONTENT_WIDTH - 18, baseY);
    const pulsePath = pulseBuilder.detach();
    try {
      paint.reset();
      paint.setAntiAlias(true);
      paint.setStyle(PaintStyle.Stroke);
      paint.setStrokeWidth(1.8);
      paint.setColor(Skia.Color("rgba(235, 28, 42, 0.22)"));
      canvas.drawPath(pulsePath, paint);
    } finally {
      pulsePath.dispose();
      pulseBuilder.dispose();
    }

    paint.reset();
    paint.setAntiAlias(true);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(1.6);
    paint.setColor(Skia.Color("rgba(220, 28, 28, 0.50)"));
    canvas.drawRRect(rrect, paint);

    const cells: readonly {
      readonly label: string;
      readonly value: string;
      readonly color: string;
    }[] = [
      { label: "PRESENCIA EMF", value: report.emfReading, color: "#ff4d5a" },
      { label: "PSICOFONÍA", value: report.frequencyHz, color: "#f4f4f5" },
      { label: "FRÍO MORTAL", value: report.temperatureDrop, color: "#fda4af" },
    ];

    const colW = CARD_CONTENT_WIDTH / 3;
    cells.forEach((cell, i) => {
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
    });
  } finally {
    rect.dispose();
  }
}
