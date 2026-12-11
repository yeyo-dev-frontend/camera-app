import type { SkCanvas, SkFont, SkPaint } from "@shopify/react-native-skia";

export function measureTextWidth(font: SkFont, text: string): number {
  if (!text) return 0;
  try {
    const bounds = font.measureText(text);
    if (Number.isFinite(bounds?.width) && bounds.width > 0) {
      return bounds.width;
    }
  } catch {}
  return text.length * font.getSize() * 0.56;
}

export function truncateToWidth(
  font: SkFont,
  text: string,
  maxWidth: number,
): string {
  const trimmed = text.trim();
  if (!trimmed || measureTextWidth(font, trimmed) <= maxWidth) return trimmed;
  let end = trimmed.length;
  while (end > 1) {
    end -= 1;
    const candidate = `${trimmed.slice(0, end).trimEnd()}…`;
    if (measureTextWidth(font, candidate) <= maxWidth) {
      return candidate;
    }
  }
  return "…";
}

export function wrapTextToLines(
  font: SkFont,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean || maxLines <= 0) return [];

  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (measureTextWidth(font, candidate) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      if (lines.length === maxLines) {
        const remaining = [word, ...words.slice(i + 1)].join(" ");
        lines[maxLines - 1] = truncateToWidth(
          font,
          `${lines[maxLines - 1]} ${remaining}`,
          maxWidth,
        );
        return lines;
      }
      current = word;
    } else {
      lines.push(truncateToWidth(font, word, maxWidth));
      if (lines.length === maxLines) return lines;
      current = "";
    }
  }

  if (current) {
    if (lines.length < maxLines) {
      lines.push(truncateToWidth(font, current, maxWidth));
    } else {
      lines[maxLines - 1] = truncateToWidth(
        font,
        `${lines[maxLines - 1]} ${current}`,
        maxWidth,
      );
    }
  }

  return lines;
}

export function drawWrappedText(
  canvas: SkCanvas,
  font: SkFont,
  paint: SkPaint,
  text: string,
  x: number,
  startBaselineY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
): number {
  const lines = wrapTextToLines(font, text, maxWidth, maxLines);
  lines.forEach((line, index) => {
    canvas.drawText(line, x, startBaselineY + index * lineHeight, paint, font);
  });
  return lines.length;
}

export function formatDiagnosticSensorTag(
  threatLevel = "MODERADO",
  checksum = "",
): string {
  const cleanThreat = threatLevel.trim().toUpperCase();
  const classCode =
    cleanThreat === "CRÍTICO"
      ? "CLASE IV"
      : cleanThreat === "ALTO"
        ? "CLASE III"
        : cleanThreat === "MODERADO"
          ? "CLASE II"
          : "CLASE I";
  const node = checksum.trim().slice(0, 4).toUpperCase();
  return node
    ? `ANOMALÍA ÓPTICA · ${classCode} · #${node}`
    : `ANOMALÍA ÓPTICA · ${classCode}`;
}

export function formatHorrorFilterTag(
  _filterName?: string,
  intensityPct = 100,
  filterId?: string,
): string {
  if (filterId === "original" || intensityPct <= 0) {
    return "REGISTRO ÓPTICO · LENTE LIMPIO";
  }
  const classCode =
    intensityPct >= 85
      ? "CLASE IV"
      : intensityPct >= 55
        ? "CLASE III"
        : "CLASE II";
  return `ANOMALÍA ÓPTICA · ${classCode}`;
}
