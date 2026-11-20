import React, { useCallback, useState } from "react";

import { GLOW_SHADOWS, MONO_FONT_STYLE } from "../../../constants/shadows";
import {
  EXPOSURE_PRESETS,
  EXPOSURE_STEP,
  formatExposureLabel,
  formatZoomLabel,
  MAX_EXPOSURE_BIAS,
  MAX_ZOOM_FACTOR,
  MIN_EXPOSURE_BIAS,
  MIN_ZOOM_FACTOR,
  ZOOM_PRESETS,
  ZOOM_STEP,
} from "../../../utils/cameraHardwareControls";
import { Box, Btn, Paragraph } from "../../atoms";

type ActiveOpticsPanel = "zoom" | "ev" | null;

export interface OpticsControlBarProps {
  readonly zoom: number;
  readonly exposureBias: number;
  readonly disabled: boolean;
  readonly onSelectZoom: (value: number) => void;
  readonly onStepZoom: (delta: number) => void;
  readonly onSelectExposureBias: (value: number) => void;
  readonly onStepExposureBias: (delta: number) => void;
  readonly onResetOptics: () => void;
}

function OpticsControlBarImpl({
  zoom,
  exposureBias,
  disabled,
  onSelectZoom,
  onStepZoom,
  onSelectExposureBias,
  onStepExposureBias,
  onResetOptics,
}: OpticsControlBarProps) {
  const [openPanel, setOpenPanel] = useState<ActiveOpticsPanel>(null);

  const toggleZoomPanel = useCallback(() => {
    setOpenPanel((cur) => (cur === "zoom" ? null : "zoom"));
  }, []);

  const toggleEvPanel = useCallback(() => {
    setOpenPanel((cur) => (cur === "ev" ? null : "ev"));
  }, []);

  const handleDecreaseZoom = useCallback(() => {
    onStepZoom(-ZOOM_STEP);
  }, [onStepZoom]);

  const handleIncreaseZoom = useCallback(() => {
    onStepZoom(ZOOM_STEP);
  }, [onStepZoom]);

  const handleDecreaseEv = useCallback(() => {
    onStepExposureBias(-EXPOSURE_STEP);
  }, [onStepExposureBias]);

  const handleIncreaseEv = useCallback(() => {
    onStepExposureBias(EXPOSURE_STEP);
  }, [onStepExposureBias]);

  const hasCustomOptics = zoom !== 1 || exposureBias !== 0;
  const zoomModified = zoom !== 1 || openPanel === "zoom";
  const evModified = exposureBias !== 0 || openPanel === "ev";

  return (
    <Box
      pointerEvents="box-none"
      className="absolute top-[14px] right-[14px] items-end z-20"
    >
      <Box className="flex-row items-center gap-1.5">
        {hasCustomOptics && (
          <Btn
            disabled={disabled}
            onPress={onResetOptics}
            accessibilityLabel="Restablecer zoom y exposición"
            className="min-h-[30px] px-2 rounded-[3px] bg-[#080102]/90 border border-white/20 items-center justify-center"
          >
            <Paragraph
              style={MONO_FONT_STYLE}
              className="text-[#d4d4d8] text-[10px] font-bold"
            >
              ↺
            </Paragraph>
          </Btn>
        )}

        <Btn
          disabled={disabled}
          onPress={toggleZoomPanel}
          accessibilityLabel={`Control de zoom ${formatZoomLabel(zoom)}`}
          accessibilityState={{ selected: openPanel === "zoom", disabled }}
          className={`min-h-[30px] px-2.5 rounded-[3px] border items-center justify-center ${
            zoomModified
              ? "bg-[#3d060b]/90 border-crimson-500"
              : "bg-[#080102]/85 border-white/20"
          }`}
        >
          <Paragraph
            style={MONO_FONT_STYLE}
            className={`text-[10px] font-bold tracking-[1px] ${
              zoomModified ? "text-[#fff3ec]" : "text-[#d4d4d8]"
            }`}
          >
            {formatZoomLabel(zoom)}
          </Paragraph>
        </Btn>

        <Btn
          disabled={disabled}
          onPress={toggleEvPanel}
          accessibilityLabel={`Control de exposición ${formatExposureLabel(exposureBias)}`}
          accessibilityState={{ selected: openPanel === "ev", disabled }}
          className={`min-h-[30px] px-2.5 rounded-[3px] border items-center justify-center ${
            evModified
              ? "bg-[#3d060b]/90 border-crimson-500"
              : "bg-[#080102]/85 border-white/20"
          }`}
        >
          <Paragraph
            style={MONO_FONT_STYLE}
            className={`text-[10px] font-bold tracking-[1px] ${
              evModified ? "text-[#fff3ec]" : "text-[#d4d4d8]"
            }`}
          >
            {formatExposureLabel(exposureBias)}
          </Paragraph>
        </Btn>
      </Box>

      {openPanel === "zoom" && (
        <Box
          style={GLOW_SHADOWS.thumb}
          className="mt-1.5 px-2.5 py-2 rounded-[3px] bg-[#080102]/95 border border-crimson-500/80 items-center gap-1.5"
        >
          <Box className="flex-row items-center gap-1.5">
            <Btn
              disabled={disabled || zoom <= MIN_ZOOM_FACTOR}
              onPress={handleDecreaseZoom}
              accessibilityLabel="Reducir zoom"
              className="w-7 h-7 rounded-[2px] bg-obsidian-800 border border-white/15 items-center justify-center"
            >
              <Paragraph className="text-bone-100 text-sm font-bold">
                −
              </Paragraph>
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
                  className={`px-2 py-1 rounded-[2px] border ${
                    active
                      ? "bg-[#8c0e0e]/70 border-crimson-500"
                      : "bg-obsidian-800 border-white/10"
                  }`}
                >
                  <Paragraph
                    style={MONO_FONT_STYLE}
                    className={`text-[10px] font-bold ${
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
              onPress={handleIncreaseZoom}
              accessibilityLabel="Aumentar zoom"
              className="w-7 h-7 rounded-[2px] bg-obsidian-800 border border-white/15 items-center justify-center"
            >
              <Paragraph className="text-bone-100 text-sm font-bold">
                +
              </Paragraph>
            </Btn>
          </Box>
        </Box>
      )}

      {openPanel === "ev" && (
        <Box
          style={GLOW_SHADOWS.thumb}
          className="mt-1.5 px-2.5 py-2 rounded-[3px] bg-[#080102]/95 border border-crimson-500/80 items-center gap-1.5"
        >
          <Box className="flex-row items-center gap-1.5">
            <Btn
              disabled={disabled || exposureBias <= MIN_EXPOSURE_BIAS}
              onPress={handleDecreaseEv}
              accessibilityLabel="Reducir exposición"
              className="w-7 h-7 rounded-[2px] bg-obsidian-800 border border-white/15 items-center justify-center"
            >
              <Paragraph className="text-bone-100 text-sm font-bold">
                −
              </Paragraph>
            </Btn>
            {EXPOSURE_PRESETS.map((preset) => {
              const active = Math.abs(exposureBias - preset) < 0.05;
              const label = preset > 0 ? `+${preset}` : String(preset);
              return (
                <Btn
                  key={preset}
                  disabled={disabled}
                  onPress={() => onSelectExposureBias(preset)}
                  accessibilityLabel={`Exposición ${label} EV`}
                  accessibilityState={{ selected: active, disabled }}
                  className={`px-2 py-1 rounded-[2px] border ${
                    active
                      ? "bg-[#8c0e0e]/70 border-crimson-500"
                      : "bg-obsidian-800 border-white/10"
                  }`}
                >
                  <Paragraph
                    style={MONO_FONT_STYLE}
                    className={`text-[10px] font-bold ${
                      active ? "text-bone-100" : "text-[#9e9ea8]"
                    }`}
                  >
                    {label}
                  </Paragraph>
                </Btn>
              );
            })}
            <Btn
              disabled={disabled || exposureBias >= MAX_EXPOSURE_BIAS}
              onPress={handleIncreaseEv}
              accessibilityLabel="Aumentar exposición"
              className="w-7 h-7 rounded-[2px] bg-obsidian-800 border border-white/15 items-center justify-center"
            >
              <Paragraph className="text-bone-100 text-sm font-bold">
                +
              </Paragraph>
            </Btn>
          </Box>
        </Box>
      )}
    </Box>
  );
}

export const OpticsControlBar = React.memo(OpticsControlBarImpl);
