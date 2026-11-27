import React from "react";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import type { ParanormalReport } from "../../../types/paranormal";
import { Box, Btn, Paragraph } from "../../atoms";
import { BloodButton } from "../blood-button/BloodButton";

interface ThreatStyleConfig {
  readonly badgeBox: string;
  readonly badgeText: string;
  readonly barActive: string;
  readonly level: number;
}

const THREAT_STYLES: Record<string, ThreatStyleConfig> = {
  CRÍTICO: {
    badgeBox: "border-[#ff2b2b]/75 bg-[#36040a]",
    badgeText: "text-[#ff6b6b]",
    barActive: "bg-[#ff2b2b]",
    level: 4,
  },
  ALTO: {
    badgeBox: "border-[#f97316]/70 bg-[#2d1004]",
    badgeText: "text-[#fdba74]",
    barActive: "bg-[#f97316]",
    level: 3,
  },
  MODERADO: {
    badgeBox: "border-[#facc15]/55 bg-[#261f05]",
    badgeText: "text-[#fde047]",
    barActive: "bg-[#facc15]",
    level: 2,
  },
  LATENTE: {
    badgeBox: "border-white/25 bg-white/[0.06]",
    badgeText: "text-[#d4d4d8]",
    barActive: "bg-[#a1a1aa]",
    level: 1,
  },
};

const THREAT_SEGMENTS = [1, 2, 3, 4] as const;

export interface ParanormalScannerCardProps {
  readonly report: ParanormalReport | null;
  readonly loading: boolean;
  readonly onScan: () => void;
  readonly onShare?: () => void;
}

function ParanormalScannerCardImpl({
  report,
  loading,
  onScan,
  onShare,
}: ParanormalScannerCardProps) {
  if (!report) {
    return (
      <Box className="w-full px-4 py-3 bg-obsidian-950 border-t border-white/10 items-center gap-2">
        <BloodButton
          bloodVariant="corner"
          disabled={loading}
          onPress={onScan}
          className={`w-full py-2.5 px-4 rounded-[3px] border items-center justify-center ${
            loading
              ? "border-crimson-500 bg-[#2a070d]"
              : "border-crimson-500/80 bg-[#1a0508]"
          }`}
        >
          <Box className="flex-row items-center gap-2">
            <Box
              className={`w-2 h-2 rounded-full ${
                loading ? "bg-[#ff4d5a]" : "bg-[#dc1c1c]"
              }`}
            />
            <Paragraph
              style={MONO_FONT_STYLE}
              className="text-[#fff3ec] text-[10.5px] font-bold tracking-[1.5px]"
            >
              {loading
                ? "ESCANEANDO FIRMA ESPECTRAL..."
                : "REVELAR LECTURA ESPECTRAL"}
            </Paragraph>
          </Box>
        </BloodButton>
        <Paragraph
          style={MONO_FONT_STYLE}
          className="text-[#8e9099] text-[9.5px] tracking-[1.2px]"
        >
          GUARDADA EN GALERÍA
        </Paragraph>
      </Box>
    );
  }

  const threat = THREAT_STYLES[report.threatLevel] || THREAT_STYLES.MODERADO;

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
            ACTIVIDAD {report.threatLevel}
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

      <Box className="flex-row justify-between bg-[#0d0608] border border-white/10 rounded-[3px] px-3 py-2">
        <Box>
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#71717a] text-[8px] tracking-[1px]"
          >
            CAMPO EMF
          </Paragraph>
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#ff4d5a] text-[11px] font-bold mt-0.5"
          >
            {report.emfReading}
          </Paragraph>
        </Box>
        <Box>
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#71717a] text-[8px] tracking-[1px]"
          >
            FRECUENCIA
          </Paragraph>
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#e4e4e7] text-[11px] font-bold mt-0.5"
          >
            {report.frequencyHz}
          </Paragraph>
        </Box>
        <Box>
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#71717a] text-[8px] tracking-[1px]"
          >
            Δ TEMP
          </Paragraph>
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#fda4af] text-[11px] font-bold mt-0.5"
          >
            {report.temperatureDrop}
          </Paragraph>
        </Box>
      </Box>

      <Box className="gap-1">
        <Paragraph className="text-[#fca5a5] text-[10.5px] font-semibold tracking-[0.5px]">
          {report.anomalyType}
        </Paragraph>
        <Paragraph className="text-[#a1a1aa] text-[10px] leading-[14px]">
          {report.verdict}
        </Paragraph>
      </Box>

      <Box className="flex-row items-center justify-between pt-0.5">
        {report.checksum ? (
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#52525b] text-[8.5px] tracking-[1.1px]"
          >
            HASH {report.checksum}
          </Paragraph>
        ) : (
          <Box />
        )}
        {onShare && (
          <Btn
            onPress={onShare}
            accessibilityRole="button"
            accessibilityLabel="Compartir informe espectral"
            className="py-1.5 px-3 rounded-[3px] border border-crimson-500/45 bg-[#1b0609] items-center"
          >
            <Paragraph
              style={MONO_FONT_STYLE}
              className="text-[#ffe4e4] text-[9.5px] font-bold tracking-[1.2px]"
            >
              COMPARTIR INFORME
            </Paragraph>
          </Btn>
        )}
      </Box>
    </Box>
  );
}

export const ParanormalScannerCard = React.memo(ParanormalScannerCardImpl);
