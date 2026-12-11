import React from "react";
import { useBackgroundCaptureCount } from "../../../hooks/camera-controller/useBackgroundCaptureCount";
import type { CapturePhase } from "../../../types/capture";
import { Box, Paragraph } from "../../atoms";

const LABELS: Record<CapturePhase, string | null> = {
  idle: null,
  preparing: "Abriendo el portal…",
  countdown: "Cuenta del ritual…",
  capturing: "Atrapando el alma…",
  recording: null,
  finalizing: "Cerrando la grabación maldita…",
  processing: "Invocando la maldición…",
  saving: "Sellando la evidencia…",
};

export function CaptureProgress({ phase }: { readonly phase: CapturePhase }) {
  const pending = useBackgroundCaptureCount();
  const label =
    LABELS[phase] ??
    (pending > 0
      ? pending === 1
        ? "Revelando la maldición…"
        : `Revelando ${pending} maldiciones…`
      : null);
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
