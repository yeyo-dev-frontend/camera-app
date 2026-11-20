import React from "react";

import type { ParanormalReport } from "../../../types/paranormal";
import { Box, Btn, Paragraph } from "../../atoms";
import { BloodButton } from "../blood-button/BloodButton";

const THREAT_COLORS: Record<string, string> = {
  CRÍTICO: "text-[#ff2b2b] border-[#ff2b2b]/60 bg-[#320509]",
  ALTO: "text-[#f97316] border-[#f97316]/60 bg-[#2b1004]",
  MODERADO: "text-[#facc15] border-[#facc15]/50 bg-[#261f05]",
  LATENTE: "text-[#a1a1aa] border-white/20 bg-white/5",
};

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
          className="w-full py-2.5 px-4 rounded-[3px] border border-crimson-500/80 bg-[#1a0508] items-center justify-center"
        >
          <Paragraph className="text-[#fff3ec] text-[11px] font-bold tracking-[1.6px]">
            {loading ? "ANALIZANDO CAPTURA..." : "REVELAR LECTURA ESPECTRAL"}
          </Paragraph>
        </BloodButton>
        <Paragraph className="text-[#8e9099] text-[10px] tracking-[1.1px]">
          GUARDADA EN GALERÍA
        </Paragraph>
      </Box>
    );
  }

  const badgeStyle =
    THREAT_COLORS[report.threatLevel] || THREAT_COLORS.MODERADO;

  return (
    <Box className="w-full px-4 py-3 bg-obsidian-950 border-t border-crimson-500/40 gap-2">
      <Box className="flex-row items-center justify-between">
        <Paragraph className="text-[#e4e4e7] text-[10px] font-bold tracking-[1.3px]">
          {report.caseId}
        </Paragraph>
        <Box className={`px-2 py-0.5 rounded-[2px] border ${badgeStyle}`}>
          <Paragraph className="text-[9px] font-black tracking-[1.2px] text-[#fff3ec]">
            ACTIVIDAD {report.threatLevel}
          </Paragraph>
        </Box>
      </Box>

      <Box className="flex-row justify-between bg-[#0d0608] border border-white/10 rounded-[3px] px-3 py-1.5">
        <Box>
          <Paragraph className="text-[#71717a] text-[8px] tracking-[1px]">
            CAMPO EMF
          </Paragraph>
          <Paragraph className="text-[#ff4d4d] text-[11px] font-bold">
            {report.emfReading}
          </Paragraph>
        </Box>
        <Box>
          <Paragraph className="text-[#71717a] text-[8px] tracking-[1px]">
            FRECUENCIA
          </Paragraph>
          <Paragraph className="text-[#e4e4e7] text-[11px] font-bold">
            {report.frequencyHz}
          </Paragraph>
        </Box>
        <Box>
          <Paragraph className="text-[#71717a] text-[8px] tracking-[1px]">
            TEMPERATURA
          </Paragraph>
          <Paragraph className="text-[#38bdf8] text-[11px] font-bold">
            {report.temperatureDrop}
          </Paragraph>
        </Box>
      </Box>

      <Box className="gap-0.5">
        <Paragraph className="text-[#fca5a5] text-[10px] font-semibold tracking-[0.6px]">
          {report.anomalyType}
        </Paragraph>
        <Paragraph className="text-[#a1a1aa] text-[10px] leading-[14px]">
          {report.verdict}
        </Paragraph>
      </Box>

      {onShare && (
        <Btn
          onPress={onShare}
          accessibilityRole="button"
          accessibilityLabel="Compartir informe espectral"
          className="mt-1 py-1.5 px-3 rounded-[3px] border border-white/15 bg-white/[0.04] items-center"
        >
          <Paragraph className="text-[#d4d4d8] text-[10px] font-bold tracking-[1.3px]">
            COMPARTIR INFORME
          </Paragraph>
        </Btn>
      )}
    </Box>
  );
}

export const ParanormalScannerCard = React.memo(ParanormalScannerCardImpl);
