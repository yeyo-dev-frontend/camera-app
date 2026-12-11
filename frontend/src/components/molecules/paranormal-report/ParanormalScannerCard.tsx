import React from "react";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import type { ParanormalReport } from "../../../types/paranormal";
import { Box, Btn, CornerMarks, Paragraph } from "../../atoms";
import { BloodButton } from "../blood-button/BloodButton";
import { ScannerPromptPanel } from "./ScannerPromptPanel";
import { SpectralTelemetryGrid } from "./SpectralTelemetryGrid";
import { resolveThreatStyle, THREAT_SEGMENTS } from "./threatStyles";

export interface ParanormalScannerCardProps {
  readonly report: ParanormalReport | null;
  readonly loading: boolean;
  readonly sharing?: boolean;
  readonly onScan: () => void;
  readonly onShare?: () => void;
  readonly onPreviewCard?: () => void;
}

function ParanormalScannerCardImpl({
  report,
  loading,
  sharing = false,
  onScan,
  onShare,
  onPreviewCard,
}: ParanormalScannerCardProps) {
  if (!report) {
    return <ScannerPromptPanel loading={loading} onScan={onScan} />;
  }

  const threat = resolveThreatStyle(report.threatLevel);

  return (
    <Box className="w-full px-4 py-3 bg-obsidian-950 border-t border-crimson-500/45 gap-2.5">
      <Box className="flex-row items-center justify-between gap-2">
        <Box className="gap-0.5 flex-1">
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#e4e4e7] text-[10px] font-bold tracking-[1.3px]"
          >
            {report.caseId}
          </Paragraph>
          {report.phaseLabel ? (
            <Paragraph
              style={MONO_FONT_STYLE}
              className="text-[#71717a] text-[8.5px] tracking-[1px]"
            >
              {report.phaseLabel}
            </Paragraph>
          ) : null}
        </Box>
        <Box className={`px-2 py-1 rounded-[2px] border ${threat.badgeBox}`}>
          <Paragraph
            style={MONO_FONT_STYLE}
            className={`text-[8.5px] font-black tracking-[1.2px] ${threat.badgeText}`}
          >
            RIESGO {report.threatLevel}
          </Paragraph>
        </Box>
      </Box>

      <Box className="flex-row gap-1">
        {THREAT_SEGMENTS.map((seg) => (
          <Box
            key={seg}
            className={`flex-1 h-[3px] rounded-[1px] ${
              seg <= threat.level ? threat.barActive : "bg-white/10"
            }`}
          />
        ))}
      </Box>

      <SpectralTelemetryGrid
        emfReading={report.emfReading}
        frequencyHz={report.frequencyHz}
        temperatureDrop={report.temperatureDrop}
      />

      <Box className="gap-1">
        <Paragraph className="text-[#fca5a5] text-[10.5px] font-semibold tracking-[0.5px]">
          {report.anomalyType}
        </Paragraph>
        <Paragraph className="text-[#a1a1aa] text-[10px] leading-[14px]">
          {report.verdict}
        </Paragraph>
        {report.whisper ? (
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#f87171] text-[9.5px] italic tracking-[0.4px] pt-1"
          >
            {report.whisper}
          </Paragraph>
        ) : null}
      </Box>

      <Box className="flex-row items-center justify-between gap-2 pt-0.5">
        {report.checksum ? (
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#52525b] text-[8px] tracking-[1px] shrink"
          >
            HASH {report.checksum}
          </Paragraph>
        ) : (
          <Box />
        )}
        <Box className="flex-row items-center gap-1.5">
          {onPreviewCard && (
            <Btn
              disabled={sharing}
              onPress={onPreviewCard}
              accessibilityRole="button"
              accessibilityLabel="Ver tarjeta de horror"
              className="py-1.5 px-2.5 bg-obsidian-900 items-center"
            >
              <CornerMarks />
              <Paragraph
                style={MONO_FONT_STYLE}
                className="text-[#d4d4d8] text-[9px] font-bold tracking-[1px]"
              >
                TARJETA
              </Paragraph>
            </Btn>
          )}
          {onShare && (
            <BloodButton
              bloodVariant="corner"
              disabled={sharing}
              onPress={onShare}
              accessibilityRole="button"
              accessibilityLabel="Compartir tarjeta de horror con informe"
              className="py-1.5 px-3 bg-[#24060a] items-center"
            >
              <CornerMarks active />
              <Paragraph
                style={MONO_FONT_STYLE}
                className="text-[#ffe4e4] text-[9px] font-bold tracking-[1.1px]"
              >
                {sharing ? "GENERANDO..." : "COMPARTIR"}
              </Paragraph>
            </BloodButton>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export const ParanormalScannerCard = React.memo(ParanormalScannerCardImpl);
