import React from "react";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import type { FaceEffectMode } from "../../../types/faceDetection";
import { FACE_EFFECT_OPTIONS } from "../../../utils/faceEffectLabels";
import { Btn, Paragraph } from "../../atoms";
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
    <OpticsPopoverContainer title="MODO FACIAL">
      {FACE_EFFECT_OPTIONS.map((opt) => {
        const active = faceEffect === opt.mode;
        return (
          <Btn
            key={opt.mode}
            disabled={disabled}
            onPress={() => onSelectFaceMode(opt.mode)}
            accessibilityLabel={`Rostro ${opt.label}`}
            accessibilityState={{ selected: active, disabled }}
            className={`px-2 py-1 rounded-[2px] border ${
              active
                ? "bg-[#8c0e0e]/75 border-crimson-500"
                : "bg-obsidian-800 border-white/10"
            }`}
          >
            <Paragraph
              style={MONO_FONT_STYLE}
              className={`text-[9.5px] font-bold tracking-[0.7px] ${
                active ? "text-bone-100" : "text-[#9e9ea8]"
              }`}
            >
              {opt.label}
            </Paragraph>
          </Btn>
        );
      })}
    </OpticsPopoverContainer>
  );
}

export const FaceEffectPanel = React.memo(FaceEffectPanelImpl);
