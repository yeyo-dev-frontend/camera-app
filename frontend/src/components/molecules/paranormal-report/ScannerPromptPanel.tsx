import React from "react";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import { Box, Paragraph } from "../../atoms";
import { BloodButton } from "../blood-button/BloodButton";

export interface ScannerPromptPanelProps {
  readonly loading: boolean;
  readonly onScan: () => void;
}

function ScannerPromptPanelImpl({ loading, onScan }: ScannerPromptPanelProps) {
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

export const ScannerPromptPanel = React.memo(ScannerPromptPanelImpl);
