import React, { useCallback } from "react";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import {
  BRIGHTNESS_PRESET_OPTIONS,
  EXPOSURE_STEP,
  MAX_EXPOSURE_BIAS,
  MIN_EXPOSURE_BIAS,
} from "../../../utils/cameraHardwareControls";
import { Btn, CornerMarks, Paragraph } from "../../atoms";
import { OpticsPopoverContainer } from "./OpticsPopoverContainer";

export interface BrightnessControlPanelProps {
  readonly exposureBias: number;
  readonly disabled: boolean;
  readonly onSelectExposureBias: (value: number) => void;
  readonly onStepExposureBias: (delta: number) => void;
}

function BrightnessControlPanelImpl({
  exposureBias,
  disabled,
  onSelectExposureBias,
  onStepExposureBias,
}: BrightnessControlPanelProps) {
  const handleDecrease = useCallback(
    () => onStepExposureBias(-EXPOSURE_STEP),
    [onStepExposureBias],
  );
  const handleIncrease = useCallback(
    () => onStepExposureBias(EXPOSURE_STEP),
    [onStepExposureBias],
  );

  const formattedEv =
    exposureBias > 0 ? `+${exposureBias.toFixed(1)}` : exposureBias.toFixed(1);

  return (
    <OpticsPopoverContainer title={`LUZ INVOCADA · ${formattedEv}`}>
      <Btn
        disabled={disabled || exposureBias <= MIN_EXPOSURE_BIAS}
        onPress={handleDecrease}
        accessibilityLabel="Bajar brillo"
        className="w-8 h-8 bg-black/40 items-center justify-center"
      >
        <CornerMarks size={6} />
        <Paragraph className="text-bone-100 text-sm font-bold">−</Paragraph>
      </Btn>
      {BRIGHTNESS_PRESET_OPTIONS.map((option) => {
        const active =
          (option.value < 0 && exposureBias <= -0.3) ||
          (option.value > 0 && exposureBias >= 0.3) ||
          (option.value === 0 && exposureBias > -0.3 && exposureBias < 0.3);
        return (
          <Btn
            key={option.label}
            disabled={disabled}
            onPress={() => onSelectExposureBias(option.value)}
            accessibilityLabel={`Brillo ${option.label}`}
            accessibilityState={{ selected: active, disabled }}
            className={`px-2 py-1.5 ${
              active ? "bg-[#5a080e]/55" : "bg-black/40"
            }`}
          >
            <CornerMarks active={active} size={6} />
            <Paragraph
              style={MONO_FONT_STYLE}
              className={`text-[9.5px] font-bold tracking-[0.6px] ${
                active ? "text-bone-100" : "text-[#9e9ea8]"
              }`}
            >
              {option.label}
            </Paragraph>
          </Btn>
        );
      })}
      <Btn
        disabled={disabled || exposureBias >= MAX_EXPOSURE_BIAS}
        onPress={handleIncrease}
        accessibilityLabel="Subir brillo"
        className="w-8 h-8 bg-black/40 items-center justify-center"
      >
        <CornerMarks size={6} />
        <Paragraph className="text-bone-100 text-sm font-bold">+</Paragraph>
      </Btn>
    </OpticsPopoverContainer>
  );
}

export const BrightnessControlPanel = React.memo(BrightnessControlPanelImpl);
