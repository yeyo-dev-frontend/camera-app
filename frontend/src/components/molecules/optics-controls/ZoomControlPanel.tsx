import React, { useCallback } from "react";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import {
  formatZoomLabel,
  MAX_ZOOM_FACTOR,
  MIN_ZOOM_FACTOR,
  ZOOM_PRESETS,
  ZOOM_STEP,
} from "../../../utils/cameraHardwareControls";
import { Btn, CornerMarks, Paragraph } from "../../atoms";
import { OpticsPopoverContainer } from "./OpticsPopoverContainer";

export interface ZoomControlPanelProps {
  readonly zoom: number;
  readonly disabled: boolean;
  readonly onSelectZoom: (value: number) => void;
  readonly onStepZoom: (delta: number) => void;
}

function ZoomControlPanelImpl({
  zoom,
  disabled,
  onSelectZoom,
  onStepZoom,
}: ZoomControlPanelProps) {
  const handleDecrease = useCallback(
    () => onStepZoom(-ZOOM_STEP),
    [onStepZoom],
  );
  const handleIncrease = useCallback(() => onStepZoom(ZOOM_STEP), [onStepZoom]);

  return (
    <OpticsPopoverContainer
      title={`EL ENTE SE ACERCA · ${formatZoomLabel(zoom).toUpperCase()}`}
    >
      <Btn
        disabled={disabled || zoom <= MIN_ZOOM_FACTOR}
        onPress={handleDecrease}
        accessibilityLabel="Alejar zoom"
        className="w-8 h-8 bg-black/40 items-center justify-center"
      >
        <CornerMarks size={6} />
        <Paragraph className="text-bone-100 text-sm font-bold">−</Paragraph>
      </Btn>
      {ZOOM_PRESETS.map((preset) => {
        const active = Math.abs(zoom - preset) < 0.05;
        return (
          <Btn
            key={preset}
            disabled={disabled}
            onPress={() => onSelectZoom(preset)}
            accessibilityLabel={`Zoom ${preset}x`}
            accessibilityState={{ selected: active, disabled }}
            className={`px-2 py-1.5 ${
              active ? "bg-[#5a080e]/55" : "bg-black/40"
            }`}
          >
            <CornerMarks active={active} size={6} />
            <Paragraph
              style={MONO_FONT_STYLE}
              className={`text-[9.5px] font-bold ${
                active ? "text-bone-100" : "text-[#9e9ea8]"
              }`}
            >
              {preset}X
            </Paragraph>
          </Btn>
        );
      })}
      <Btn
        disabled={disabled || zoom >= MAX_ZOOM_FACTOR}
        onPress={handleIncrease}
        accessibilityLabel="Acercar zoom"
        className="w-8 h-8 bg-black/40 items-center justify-center"
      >
        <CornerMarks size={6} />
        <Paragraph className="text-bone-100 text-sm font-bold">+</Paragraph>
      </Btn>
    </OpticsPopoverContainer>
  );
}

export const ZoomControlPanel = React.memo(ZoomControlPanelImpl);
