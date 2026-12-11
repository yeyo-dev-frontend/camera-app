import React from "react";
import { ScrollView, useWindowDimensions } from "react-native";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import type { FaceEffectMode } from "../../../types/faceDetection";
import { FACE_EFFECT_OPTIONS } from "../../../utils/faceEffectLabels";
import { Btn, CornerMarks, Paragraph } from "../../atoms";
import { OpticsPopoverContainer } from "./OpticsPopoverContainer";

export interface FaceEffectPanelProps {
  readonly faceEffect: FaceEffectMode;
  readonly disabled: boolean;
  readonly onSelectFaceMode: (mode: FaceEffectMode) => void;
}

// One swipeable row so the face stays visible while trying masks.
const MAX_STRIP_WIDTH = 320;

function FaceEffectPanelImpl({
  faceEffect,
  disabled,
  onSelectFaceMode,
}: FaceEffectPanelProps) {
  const { width } = useWindowDimensions();
  const stripWidth = Math.min(width - 64, MAX_STRIP_WIDTH);
  return (
    <OpticsPopoverContainer title="DESLIZA Y ELIGE TU MÁSCARA" transparent>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ maxWidth: stripWidth }}
        contentContainerStyle={{ gap: 6 }}
        keyboardShouldPersistTaps="handled"
      >
        {FACE_EFFECT_OPTIONS.map((opt) => {
          const active = faceEffect === opt.mode;
          const label = opt.mode === "off" ? "✕ QUITAR" : opt.label;
          return (
            <Btn
              key={opt.mode}
              disabled={disabled}
              onPress={() => onSelectFaceMode(opt.mode)}
              accessibilityLabel={`Máscara ${opt.label}`}
              accessibilityState={{ selected: active, disabled }}
              className={`h-[40px] px-3 justify-center ${
                active ? "bg-[#5a080e]/60" : "bg-black/25"
              }`}
            >
              <CornerMarks active={active} />
              <Paragraph
                style={MONO_FONT_STYLE}
                className={`text-[11px] font-bold tracking-[0.7px] ${
                  active ? "text-bone-100" : "text-[#c4c4cc]"
                }`}
              >
                {label}
              </Paragraph>
            </Btn>
          );
        })}
      </ScrollView>
    </OpticsPopoverContainer>
  );
}

export const FaceEffectPanel = React.memo(FaceEffectPanelImpl);
