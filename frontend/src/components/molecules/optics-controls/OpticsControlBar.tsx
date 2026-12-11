import React, { useCallback, useState } from "react";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import type { FaceEffectMode } from "../../../types/faceDetection";
import {
  formatBrightnessLabel,
  formatZoomLabel,
} from "../../../utils/cameraHardwareControls";
import { formatFaceEffectBadge } from "../../../utils/faceEffectLabels";
import { Box, Btn, IconBrightness, IconFaceScan, Paragraph } from "../../atoms";
import { BrightnessControlPanel } from "./BrightnessControlPanel";
import { FaceEffectPanel } from "./FaceEffectPanel";
import { ZoomControlPanel } from "./ZoomControlPanel";

type ActiveOpticsPanel = "zoom" | "brightness" | "face" | null;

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

  const toggleZoomPanel = useCallback(
    () => setOpenPanel((cur) => (cur === "zoom" ? null : "zoom")),
    [],
  );
  const toggleBrightnessPanel = useCallback(
    () => setOpenPanel((cur) => (cur === "brightness" ? null : "brightness")),
    [],
  );
  const toggleFacePanel = useCallback(
    () => setOpenPanel((cur) => (cur === "face" ? null : "face")),
    [],
  );

  const handleSelectFaceMode = useCallback(
    (mode: FaceEffectMode) => {
      // Keep the strip open so masks can be tried one after another.
      onSelectFaceEffect?.(mode);
    },
    [onSelectFaceEffect],
  );

  const handleReset = useCallback(() => {
    onResetOptics();
    setOpenPanel(null);
  }, [onResetOptics]);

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
      className="absolute top-[20px] right-[20px] items-end z-20"
    >
      <Box className="flex-row items-center gap-1.5">
        {hasCustomOptics && (
          <Btn
            disabled={disabled}
            onPress={handleReset}
            accessibilityLabel="Restablecer zoom, brillo y efecto facial"
            className="min-h-[44px] px-3 rounded-[3px] bg-[#080102]/90 border border-white/20 items-center justify-center"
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
            className={`min-h-[44px] px-3 rounded-[3px] border flex-row items-center gap-1.5 ${
              faceModified
                ? "bg-[#3d060b]/92 border-crimson-500"
                : "bg-[#080102]/85 border-white/20"
            }`}
          >
            <IconFaceScan
              size={14}
              color={faceModified ? "#ff5c6c" : "#c8c8d0"}
            />
            <Paragraph
              style={MONO_FONT_STYLE}
              className={`text-[11px] font-bold tracking-[0.9px] ${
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
          className={`min-h-[44px] px-3 rounded-[3px] border items-center justify-center ${
            zoomModified
              ? "bg-[#3d060b]/92 border-crimson-500"
              : "bg-[#080102]/85 border-white/20"
          }`}
        >
          <Paragraph
            style={MONO_FONT_STYLE}
            className={`text-[11px] font-bold tracking-[0.9px] ${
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
          className={`min-h-[44px] px-3 rounded-[3px] border flex-row items-center gap-1 ${
            brightnessModified
              ? "bg-[#3d060b]/92 border-crimson-500"
              : "bg-[#080102]/85 border-white/20"
          }`}
        >
          <IconBrightness
            size={13}
            color={brightnessModified ? "#ffb4a8" : "#c8c8d0"}
          />
          <Paragraph
            style={MONO_FONT_STYLE}
            className={`text-[11px] font-bold tracking-[0.8px] ${
              brightnessModified ? "text-[#fff3ec]" : "text-[#d4d4d8]"
            }`}
          >
            {formatBrightnessLabel(exposureBias)}
          </Paragraph>
        </Btn>
      </Box>

      {activePanel === "face" && showFaceControl && onSelectFaceEffect && (
        <FaceEffectPanel
          faceEffect={faceEffect}
          disabled={disabled}
          onSelectFaceMode={handleSelectFaceMode}
        />
      )}

      {activePanel === "zoom" && (
        <ZoomControlPanel
          zoom={zoom}
          disabled={disabled}
          onSelectZoom={onSelectZoom}
          onStepZoom={onStepZoom}
        />
      )}

      {activePanel === "brightness" && (
        <BrightnessControlPanel
          exposureBias={exposureBias}
          disabled={disabled}
          onSelectExposureBias={onSelectExposureBias}
          onStepExposureBias={onStepExposureBias}
        />
      )}
    </Box>
  );
}

export const OpticsControlBar = React.memo(OpticsControlBarImpl);
