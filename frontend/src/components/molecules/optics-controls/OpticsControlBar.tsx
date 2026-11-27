import React, { useCallback, useState } from "react";

import { GLOW_SHADOWS, MONO_FONT_STYLE } from "../../../constants/shadows";
import type { FaceEffectMode } from "../../../types/camera";
import {
  BRIGHTNESS_PRESET_OPTIONS,
  EXPOSURE_STEP,
  formatBrightnessLabel,
  formatZoomLabel,
  MAX_EXPOSURE_BIAS,
  MAX_ZOOM_FACTOR,
  MIN_EXPOSURE_BIAS,
  MIN_ZOOM_FACTOR,
  ZOOM_PRESETS,
  ZOOM_STEP,
} from "../../../utils/cameraHardwareControls";
import { Box, Btn, IconBrightness, IconFaceScan, Paragraph } from "../../atoms";

type ActiveOpticsPanel = "zoom" | "brightness" | "face" | null;

const FACE_EFFECT_OPTIONS: readonly {
  readonly mode: FaceEffectMode;
  readonly label: string;
}[] = [
  { mode: "off", label: "OFF" },
  { mode: "possessed", label: "POSEÍDO" },
  { mode: "smile", label: "SONRISA" },
  { mode: "wraith", label: "ESPECTRO" },
];

function formatFaceEffectBadge(mode: FaceEffectMode): string {
  switch (mode) {
    case "possessed":
      return "POSEÍDO";
    case "smile":
      return "SONRISA";
    case "wraith":
      return "ESPECTRO";
    case "off":
    default:
      return "ROSTRO";
  }
}

export interface OpticsControlBarProps {
  readonly zoom: number;
  readonly exposureBias: number;
  readonly faceEffect?: FaceEffectMode;
  readonly showFaceControl?: boolean;
  readonly disabled: boolean;
  readonly onSelectZoom: (value: number) => void;
  readonly onStepZoom: (delta: number) => void;
  readonly onSelectExposureBias: (value: number) => void;
  readonly onStepExposureBias: (delta: number) => void;
  readonly onSelectFaceEffect?: (value: FaceEffectMode) => void;
  readonly onResetOptics: () => void;
}

function OpticsControlBarImpl({
  zoom,
  exposureBias,
  faceEffect = "off",
  showFaceControl = true,
  disabled,
  onSelectZoom,
  onStepZoom,
  onSelectExposureBias,
  onStepExposureBias,
  onSelectFaceEffect,
  onResetOptics,
}: OpticsControlBarProps) {
  const [openPanel, setOpenPanel] = useState<ActiveOpticsPanel>(null);
  const activePanel: ActiveOpticsPanel =
    !showFaceControl && openPanel === "face" ? null : openPanel;

  const toggleZoomPanel = useCallback(() => {
    setOpenPanel((cur) => (cur === "zoom" ? null : "zoom"));
  }, []);

  const toggleBrightnessPanel = useCallback(() => {
    setOpenPanel((cur) => (cur === "brightness" ? null : "brightness"));
  }, []);

  const toggleFacePanel = useCallback(() => {
    setOpenPanel((cur) => (cur === "face" ? null : "face"));
  }, []);

  const handleSelectFaceMode = useCallback(
    (mode: FaceEffectMode) => {
      onSelectFaceEffect?.(mode);
      setOpenPanel(null);
    },
    [onSelectFaceEffect],
  );

  const handleReset = useCallback(() => {
    onResetOptics();
    setOpenPanel(null);
  }, [onResetOptics]);

  const handleDecreaseZoom = useCallback(() => {
    onStepZoom(-ZOOM_STEP);
  }, [onStepZoom]);

  const handleIncreaseZoom = useCallback(() => {
    onStepZoom(ZOOM_STEP);
  }, [onStepZoom]);

  const handleDecreaseBrightness = useCallback(() => {
    onStepExposureBias(-EXPOSURE_STEP);
  }, [onStepExposureBias]);

  const handleIncreaseBrightness = useCallback(() => {
    onStepExposureBias(EXPOSURE_STEP);
  }, [onStepExposureBias]);

  const hasCustomOptics =
    zoom !== 1 ||
    exposureBias !== 0 ||
    (showFaceControl && faceEffect !== "off");
  const zoomModified = zoom !== 1 || activePanel === "zoom";
  const brightnessModified = exposureBias !== 0 || activePanel === "brightness";
  const faceModified = faceEffect !== "off" || activePanel === "face";
  const faceActive = faceEffect !== "off";

  return (
    <Box
      pointerEvents="box-none"
      className="absolute top-[18px] right-[18px] items-end z-20"
    >
      <Box className="flex-row items-center gap-1.5">
        {hasCustomOptics && (
          <Btn
            disabled={disabled}
            onPress={handleReset}
            accessibilityLabel="Restablecer zoom, brillo y efecto facial"
            className="min-h-[28px] px-2 rounded-[3px] bg-[#080102]/90 border border-white/20 items-center justify-center"
          >
            <Paragraph
              style={MONO_FONT_STYLE}
              className="text-[#d4d4d8] text-[10px] font-bold"
            >
              ↺
            </Paragraph>
          </Btn>
        )}

        {showFaceControl && onSelectFaceEffect && (
          <Btn
            disabled={disabled}
            onPress={toggleFacePanel}
            accessibilityLabel={`Efecto de rostro ${formatFaceEffectBadge(faceEffect)}`}
            accessibilityState={{ selected: activePanel === "face", disabled }}
            className={`min-h-[28px] px-2 rounded-[3px] border flex-row items-center gap-1.5 ${
              faceModified
                ? "bg-[#3d060b]/92 border-crimson-500"
                : "bg-[#080102]/85 border-white/20"
            }`}
          >
            <IconFaceScan
              size={12}
              color={faceModified ? "#ff5c6c" : "#c8c8d0"}
            />
            <Paragraph
              style={MONO_FONT_STYLE}
              className={`text-[9.5px] font-bold tracking-[0.9px] ${
                faceModified ? "text-[#fff3ec]" : "text-[#d4d4d8]"
              }`}
            >
              {formatFaceEffectBadge(faceEffect)}
            </Paragraph>
            {faceActive && (
              <Box className="w-[5px] h-[5px] rounded-full bg-[#ff2a3a]" />
            )}
          </Btn>
        )}

        <Btn
          disabled={disabled}
          onPress={toggleZoomPanel}
          accessibilityLabel={`Zoom ${formatZoomLabel(zoom)}`}
          accessibilityState={{ selected: activePanel === "zoom", disabled }}
          className={`min-h-[28px] px-2 rounded-[3px] border items-center justify-center ${
            zoomModified
              ? "bg-[#3d060b]/92 border-crimson-500"
              : "bg-[#080102]/85 border-white/20"
          }`}
        >
          <Paragraph
            style={MONO_FONT_STYLE}
            className={`text-[9.5px] font-bold tracking-[0.9px] ${
              zoomModified ? "text-[#fff3ec]" : "text-[#d4d4d8]"
            }`}
          >
            {formatZoomLabel(zoom).toUpperCase()}
          </Paragraph>
        </Btn>

        <Btn
          disabled={disabled}
          onPress={toggleBrightnessPanel}
          accessibilityLabel={`Brillo de cámara ${formatBrightnessLabel(exposureBias)}`}
          accessibilityState={{
            selected: activePanel === "brightness",
            disabled,
          }}
          className={`min-h-[28px] px-2 rounded-[3px] border flex-row items-center gap-1 ${
            brightnessModified
              ? "bg-[#3d060b]/92 border-crimson-500"
              : "bg-[#080102]/85 border-white/20"
          }`}
        >
          <IconBrightness
            size={11}
            color={brightnessModified ? "#ffb4a8" : "#c8c8d0"}
          />
          <Paragraph
            style={MONO_FONT_STYLE}
            className={`text-[9.5px] font-bold tracking-[0.8px] ${
              brightnessModified ? "text-[#fff3ec]" : "text-[#d4d4d8]"
            }`}
          >
            {formatBrightnessLabel(exposureBias)}
          </Paragraph>
        </Btn>
      </Box>

      {activePanel === "face" && showFaceControl && onSelectFaceEffect && (
        <Box
          style={GLOW_SHADOWS.thumb}
          className="mt-1.5 px-2.5 py-2 rounded-[3px] bg-[#080102]/95 border border-crimson-500/80 items-end gap-1.5"
        >
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#a1a1aa] text-[8px] font-bold tracking-[1.4px]"
          >
            MODO FACIAL
          </Paragraph>
          <Box className="flex-row items-center gap-1.5">
            {FACE_EFFECT_OPTIONS.map((opt) => {
              const active = faceEffect === opt.mode;
              return (
                <Btn
                  key={opt.mode}
                  disabled={disabled}
                  onPress={() => handleSelectFaceMode(opt.mode)}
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
          </Box>
        </Box>
      )}

      {activePanel === "zoom" && (
        <Box
          style={GLOW_SHADOWS.thumb}
          className="mt-1.5 px-2.5 py-2 rounded-[3px] bg-[#080102]/95 border border-crimson-500/80 items-end gap-1.5"
        >
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#a1a1aa] text-[8px] font-bold tracking-[1.4px]"
          >
            ZOOM ÓPTICO · {formatZoomLabel(zoom).toUpperCase()}
          </Paragraph>
          <Box className="flex-row items-center gap-1.5">
            <Btn
              disabled={disabled || zoom <= MIN_ZOOM_FACTOR}
              onPress={handleDecreaseZoom}
              accessibilityLabel="Alejar zoom"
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
                      ? "bg-[#8c0e0e]/75 border-crimson-500"
                      : "bg-obsidian-800 border-white/10"
                  }`}
                >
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
              onPress={handleIncreaseZoom}
              accessibilityLabel="Acercar zoom"
              className="w-7 h-7 rounded-[2px] bg-obsidian-800 border border-white/15 items-center justify-center"
            >
              <Paragraph className="text-bone-100 text-sm font-bold">
                +
              </Paragraph>
            </Btn>
          </Box>
        </Box>
      )}

      {activePanel === "brightness" && (
        <Box
          style={GLOW_SHADOWS.thumb}
          className="mt-1.5 px-2.5 py-2 rounded-[3px] bg-[#080102]/95 border border-crimson-500/80 items-end gap-1.5"
        >
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#a1a1aa] text-[8px] font-bold tracking-[1.4px]"
          >
            EXPOSICIÓN ·{" "}
            {exposureBias > 0
              ? `+${exposureBias.toFixed(1)}`
              : exposureBias.toFixed(1)}{" "}
            EV
          </Paragraph>
          <Box className="flex-row items-center gap-1.5">
            <Btn
              disabled={disabled || exposureBias <= MIN_EXPOSURE_BIAS}
              onPress={handleDecreaseBrightness}
              accessibilityLabel="Bajar brillo"
              className="w-7 h-7 rounded-[2px] bg-obsidian-800 border border-white/15 items-center justify-center"
            >
              <Paragraph className="text-bone-100 text-sm font-bold">
                −
              </Paragraph>
            </Btn>
            {BRIGHTNESS_PRESET_OPTIONS.map((option) => {
              const active =
                (option.value < 0 && exposureBias <= -0.3) ||
                (option.value > 0 && exposureBias >= 0.3) ||
                (option.value === 0 &&
                  exposureBias > -0.3 &&
                  exposureBias < 0.3);
              return (
                <Btn
                  key={option.label}
                  disabled={disabled}
                  onPress={() => onSelectExposureBias(option.value)}
                  accessibilityLabel={`Brillo ${option.label}`}
                  accessibilityState={{ selected: active, disabled }}
                  className={`px-2 py-1 rounded-[2px] border ${
                    active
                      ? "bg-[#8c0e0e]/75 border-crimson-500"
                      : "bg-obsidian-800 border-white/10"
                  }`}
                >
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
              onPress={handleIncreaseBrightness}
              accessibilityLabel="Subir brillo"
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
