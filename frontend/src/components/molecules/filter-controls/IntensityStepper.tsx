import React, { useCallback } from "react";

import { TEXT_GLOW_SHADOW } from "../../../constants/shadows";
import { Box, Btn, CornerMarks, Paragraph } from "../../atoms";

export interface IntensityStepperProps {
  readonly intensity: number;
  readonly disabled: boolean;
  readonly onChangeIntensity: (value: number) => void;
}

function IntensityStepperImpl({
  intensity,
  disabled,
  onChangeIntensity,
}: IntensityStepperProps) {
  const decDisabled = disabled || intensity <= 0;
  const incDisabled = disabled || intensity >= 1;

  const handleDecrease = useCallback(() => {
    onChangeIntensity(Math.max(0, Math.round((intensity - 0.05) * 100) / 100));
  }, [intensity, onChangeIntensity]);

  const handleIncrease = useCallback(() => {
    onChangeIntensity(Math.min(1, Math.round((intensity + 0.05) * 100) / 100));
  }, [intensity, onChangeIntensity]);

  return (
    <Box className="flex-row items-center bg-[#080204]/60 px-1 mt-0.5">
      <CornerMarks size={7} />
      <Btn
        accessibilityLabel="Reducir intensidad"
        accessibilityState={{ disabled: decDisabled }}
        disabled={decDisabled}
        onPress={handleDecrease}
        className={`min-w-[40px] min-h-[34px] items-center justify-center ${decDisabled ? "opacity-35" : "opacity-100"}`}
      >
        <Paragraph
          style={TEXT_GLOW_SHADOW}
          className="text-[#f5e9e3] text-[20px] tracking-[1.2px]"
        >
          −
        </Paragraph>
      </Btn>
      <Paragraph
        accessibilityLiveRegion="polite"
        style={TEXT_GLOW_SHADOW}
        className="text-[#f5e9e3] text-[9px] font-bold tracking-[1.4px] px-1"
      >
        INTENSIDAD {Math.round(intensity * 100)}%
      </Paragraph>
      <Btn
        accessibilityLabel="Aumentar intensidad"
        accessibilityState={{ disabled: incDisabled }}
        disabled={incDisabled}
        onPress={handleIncrease}
        className={`min-w-[40px] min-h-[34px] items-center justify-center ${incDisabled ? "opacity-35" : "opacity-100"}`}
      >
        <Paragraph
          style={TEXT_GLOW_SHADOW}
          className="text-[#f5e9e3] text-[20px] tracking-[1.2px]"
        >
          +
        </Paragraph>
      </Btn>
    </Box>
  );
}

export const IntensityStepper = React.memo(IntensityStepperImpl);
