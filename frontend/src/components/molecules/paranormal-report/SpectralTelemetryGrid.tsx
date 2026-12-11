import React from "react";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import { Box, Paragraph } from "../../atoms";

export interface SpectralTelemetryGridProps {
  readonly emfReading: string;
  readonly frequencyHz: string;
  readonly temperatureDrop: string;
}

interface TelemetryCellProps {
  readonly label: string;
  readonly value: string;
  readonly valueClassName: string;
}

function TelemetryCell({ label, value, valueClassName }: TelemetryCellProps) {
  return (
    <Box>
      <Paragraph
        style={MONO_FONT_STYLE}
        className="text-[#71717a] text-[8px] tracking-[1px]"
      >
        {label}
      </Paragraph>
      <Paragraph
        style={MONO_FONT_STYLE}
        className={`text-[11px] font-bold mt-0.5 ${valueClassName}`}
      >
        {value}
      </Paragraph>
    </Box>
  );
}

function SpectralTelemetryGridImpl({
  emfReading,
  frequencyHz,
  temperatureDrop,
}: SpectralTelemetryGridProps) {
  return (
    <Box className="flex-row justify-between bg-[#0d0608] border border-white/10 rounded-[3px] px-3 py-2">
      <TelemetryCell
        label="PRESENCIA EMF"
        value={emfReading}
        valueClassName="text-[#ff4d5a]"
      />
      <TelemetryCell
        label="PSICOFONÍA"
        value={frequencyHz}
        valueClassName="text-[#e4e4e7]"
      />
      <TelemetryCell
        label="FRÍO MORTAL"
        value={temperatureDrop}
        valueClassName="text-[#fda4af]"
      />
    </Box>
  );
}

export const SpectralTelemetryGrid = React.memo(SpectralTelemetryGridImpl);
