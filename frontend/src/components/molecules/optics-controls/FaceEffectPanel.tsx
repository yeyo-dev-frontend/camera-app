import React from "react";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import type { FaceEffectMode } from "../../../types/faceDetection";
import { FACE_EFFECT_OPTIONS } from "../../../utils/faceEffectLabels";
import { Box, Btn, Paragraph } from "../../atoms";
import { OpticsPopoverContainer } from "./OpticsPopoverContainer";

export interface FaceEffectPanelProps {
  readonly faceEffect: FaceEffectMode;
  readonly disabled: boolean;
  readonly onSelectFaceMode: (mode: FaceEffectMode) => void;
}

function FaceEffectPanelImpl({
  faceEffect,
  disabled,
  onSelectFaceMode,
}: FaceEffectPanelProps) {
  return (
    <OpticsPopoverContainer title="ELIGE TU MÁSCARA">
      <Box className="flex-row flex-wrap justify-end gap-1.5 w-[236px]">
        {FACE_EFFECT_OPTIONS.map((opt) => {
          const active = faceEffect === opt.mode;
          return (
            <Btn
              key={opt.mode}
              disabled={disabled}
              onPress={() => onSelectFaceMode(opt.mode)}
              accessibilityLabel={`Máscara ${opt.label}`}
              accessibilityState={{ selected: active, disabled }}
              className={`min-h-[40px] px-3 justify-center rounded-[2px] border ${
                active
                  ? "bg-[#8c0e0e]/75 border-crimson-500"
                  : "bg-obsidian-800 border-white/10"
              }`}
            >
              <Paragraph
                style={MONO_FONT_STYLE}
                className={`text-[11px] font-bold tracking-[0.7px] ${
                  active ? "text-bone-100" : "text-[#9e9ea8]"
                }`}
              >
                {opt.label}
              </Paragraph>
            </Btn>
          );
        })}
      </Box>
    </OpticsPopoverContainer>
  );
}

export const FaceEffectPanel = React.memo(FaceEffectPanelImpl);
