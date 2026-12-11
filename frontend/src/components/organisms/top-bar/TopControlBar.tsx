import React, { useCallback } from "react";
import { Platform } from "react-native";

import type { FlashMode, TimerSeconds } from "../../../types/camera";
import {
  LIGHTING_OPTIONS,
  mapLightingModeToSettings,
  resolveLightingMode,
  type LightingMode,
} from "../../../utils/settingsModalModes";
import { Box, IconGear } from "../../atoms";
import { TopActionButton } from "../../molecules/top-action/TopActionButton";
import { TopToggleButton } from "../../molecules/top-action/TopToggleButton";

const LIGHTING_CYCLE: readonly LightingMode[] = [
  "off",
  "auto",
  "flash",
  "torch",
];
const LIGHTING_ICONS = {
  off: "flash-off-outline",
  auto: "flash-outline",
  flash: "flash",
  torch: "flashlight",
} as const;
const TIMER_CYCLE: readonly TimerSeconds[] = [0, 3, 5];

export interface TopControlBarProps {
  readonly onOpenSettings: () => void;
  readonly flash: FlashMode;
  readonly enableTorch: boolean;
  readonly setFlash: (value: FlashMode) => void;
  readonly setEnableTorch: (value: boolean) => void;
  readonly timerSeconds: TimerSeconds;
  readonly setTimerSeconds: (value: TimerSeconds) => void;
  readonly isRecording: boolean;
  readonly isBusy: boolean;
}

function lightingLabel(mode: LightingMode): string {
  return LIGHTING_OPTIONS.find((o) => o.key === mode)?.label ?? "";
}

function TopControlBarImpl({
  onOpenSettings,
  flash,
  enableTorch,
  setFlash,
  setEnableTorch,
  timerSeconds,
  setTimerSeconds,
  isRecording,
  isBusy,
}: TopControlBarProps) {
  const lighting = resolveLightingMode(flash, enableTorch);
  const cycleLighting = useCallback(() => {
    const idx = LIGHTING_CYCLE.indexOf(lighting);
    const next = mapLightingModeToSettings(
      LIGHTING_CYCLE[(idx + 1) % LIGHTING_CYCLE.length],
    );
    if (flash !== next.flash) setFlash(next.flash);
    if (enableTorch !== next.enableTorch) setEnableTorch(next.enableTorch);
  }, [lighting, flash, enableTorch, setFlash, setEnableTorch]);
  const cycleTimer = useCallback(() => {
    const idx = TIMER_CYCLE.indexOf(timerSeconds);
    setTimerSeconds(TIMER_CYCLE[(idx + 1) % TIMER_CYCLE.length]);
  }, [timerSeconds, setTimerSeconds]);

  return (
    <Box
      className={`z-10 flex-row items-center justify-between px-[22px] pb-[10px] ${
        Platform.OS === "android" ? "pt-2" : "pt-1"
      }`}
    >
      <TopActionButton
        accessibilityLabel="Altar del ritual (ajustes)"
        onPress={onOpenSettings}
        auraIntensity={0.55}
        dripHeight={22}
      >
        <IconGear size={22} color="#d8d8dc" />
      </TopActionButton>

      <Box className="flex-row items-center gap-2">
        <TopToggleButton
          icon="hourglass-outline"
          caption={timerSeconds === 0 ? "YA" : `${timerSeconds} LATIDOS`}
          active={timerSeconds > 0}
          onPress={cycleTimer}
          disabled={isRecording || isBusy}
          accessibilityLabel={`Cuenta del ritual: ${
            timerSeconds === 0 ? "sin espera" : `${timerSeconds} segundos`
          }`}
        />
        <TopToggleButton
          icon={LIGHTING_ICONS[lighting]}
          caption={lightingLabel(lighting)}
          active={lighting !== "off"}
          onPress={cycleLighting}
          disabled={isBusy}
          accessibilityLabel={`Luz para espíritus: ${lightingLabel(lighting)}`}
        />
      </Box>
    </Box>
  );
}

export const TopControlBar = React.memo(TopControlBarImpl);
