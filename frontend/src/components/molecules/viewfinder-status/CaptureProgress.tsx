import React from "react";
import type { CapturePhase } from "../../../types/capture";
import { Box, Paragraph } from "../../atoms";

const LABELS: Record<CapturePhase, string | null> = {
  idle: null,
  preparing: "Preparando cámara…",
  countdown: "Temporizador activo…",
  capturing: "Capturando foto…",
  recording: null,
  finalizing: "Finalizando video…",
  processing: "Aplicando efectos…",
  saving: "Guardando en la galería…",
};

export function CaptureProgress({ phase }: { readonly phase: CapturePhase }) {
  const label = LABELS[phase];
  return (
    <Box className="h-8 px-4 justify-center" accessibilityLiveRegion="polite">
      <Paragraph
        className="text-bone-100 text-center text-xs"
        accessibilityRole="text"
      >
        {label ?? ""}
      </Paragraph>
    </Box>
  );
}
