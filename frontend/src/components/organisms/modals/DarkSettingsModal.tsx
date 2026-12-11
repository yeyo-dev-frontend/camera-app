import {
  VIDEO_QUALITY_OPTIONS,
  type VideoQuality,
} from "../../../services/video/videoCapturePolicy";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useMemo } from "react";
import { Modal, ScrollView, useWindowDimensions } from "react-native";

import { GLOW_SHADOWS } from "../../../constants/shadows";
import {
  FILTER_COLLECTION_OPTIONS,
  PHOTO_QUALITY_OPTIONS,
  TIMER_OPTIONS,
} from "../../../constants/theme";
import type {
  FlashMode,
  PhotoQuality,
  SceneProfile,
  TimerSeconds,
} from "../../../types/camera";
import type { FilterCollectionKey } from "../../../types/filters";
import {
  HUD_DISPLAY_OPTIONS,
  LIGHTING_OPTIONS,
  mapHudDisplayModeToSettings,
  mapLightingModeToSettings,
  resolveHudDisplayMode,
  resolveLightingMode,
  type HudDisplayMode,
  type LightingMode,
} from "../../../utils/settingsModalModes";
import { Box, PressArea } from "../../atoms";
import { ModalHeaderBar } from "../../molecules/settings-controls/ModalHeaderBar";
import { SceneProfileSelector } from "../../molecules/settings-controls/SceneProfileSelector";
import { SegmentedOptionRow } from "../../molecules/settings-controls/SegmentedOptionRow";
import { SettingToggleItem } from "../../molecules/settings-controls/SettingToggleItem";

export interface DarkSettingsModalProps {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly flash: FlashMode;
  readonly setFlash: (value: FlashMode) => void;
  readonly enableTorch: boolean;
  readonly setEnableTorch: (value: boolean) => void;
  readonly timerSeconds: TimerSeconds;
  readonly setTimerSeconds: (value: TimerSeconds) => void;
  readonly videoQuality: VideoQuality;
  readonly setVideoQuality: (value: VideoQuality) => void;
  readonly photoQuality: PhotoQuality;
  readonly setPhotoQuality: (value: PhotoQuality) => void;
  readonly filterCollection: FilterCollectionKey;
  readonly onSelectFilterCollection: (value: FilterCollectionKey) => void;
  readonly showFilterBar: boolean;
  readonly setShowFilterBar: (value: boolean) => void;
  readonly showParanormalOverlay: boolean;
  readonly setShowParanormalOverlay: (value: boolean) => void;
  readonly showGuides: boolean;
  readonly setShowGuides: (value: boolean) => void;
  readonly mirrorFront: boolean;
  readonly setMirrorFront: (value: boolean) => void;
  readonly activeProfileId: string;
  readonly sceneProfiles: SceneProfile[];
  readonly onApplySceneProfile: (profileId: string) => void;
}

function DarkSettingsModalImpl({
  visible,
  onClose,
  flash,
  setFlash,
  enableTorch,
  setEnableTorch,
  timerSeconds,
  setTimerSeconds,
  videoQuality,
  setVideoQuality,
  photoQuality,
  setPhotoQuality,
  filterCollection,
  onSelectFilterCollection,
  showFilterBar,
  setShowFilterBar,
  showParanormalOverlay,
  setShowParanormalOverlay,
  showGuides,
  setShowGuides,
  mirrorFront,
  setMirrorFront,
  activeProfileId,
  sceneProfiles,
  onApplySceneProfile,
}: DarkSettingsModalProps) {
  const { height: windowHeight } = useWindowDimensions();

  const lightingMode = useMemo(
    () => resolveLightingMode(flash, enableTorch),
    [flash, enableTorch],
  );

  const handleSelectLighting = useCallback(
    (mode: LightingMode) => {
      const next = mapLightingModeToSettings(mode);
      if (flash !== next.flash) setFlash(next.flash);
      if (enableTorch !== next.enableTorch) setEnableTorch(next.enableTorch);
    },
    [flash, enableTorch, setFlash, setEnableTorch],
  );

  const hudDisplayMode = useMemo(
    () =>
      resolveHudDisplayMode(showFilterBar, showParanormalOverlay, showGuides),
    [showFilterBar, showParanormalOverlay, showGuides],
  );

  const handleSelectHudDisplay = useCallback(
    (mode: HudDisplayMode) => {
      const next = mapHudDisplayModeToSettings(mode);
      if (showFilterBar !== next.showFilterBar) {
        setShowFilterBar(next.showFilterBar);
      }
      if (showParanormalOverlay !== next.showParanormalOverlay) {
        setShowParanormalOverlay(next.showParanormalOverlay);
      }
      if (showGuides !== next.showGuides) setShowGuides(next.showGuides);
    },
    [
      showFilterBar,
      showParanormalOverlay,
      showGuides,
      setShowFilterBar,
      setShowParanormalOverlay,
      setShowGuides,
    ],
  );

  if (!visible) return null;

  const scrollMaxHeight = Math.max(320, Math.round(windowHeight * 0.78));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Box className="flex-1 items-center justify-center p-[20px]">
        <PressArea
          className="absolute inset-0 bg-black/80"
          onPress={onClose}
          accessibilityLabel="Cerrar ajustes"
        />
        <Box
          style={GLOW_SHADOWS.sheet}
          className="w-full max-w-[365px] rounded-[4px] border border-[#dc1c1c]/65 overflow-hidden"
        >
          <LinearGradient
            colors={["#130709", "#08070a", "#050506"]}
            className="px-5 pt-5 pb-4"
          >
            <ModalHeaderBar title="AJUSTES RÁPIDOS" onClose={onClose} />
            <Box className="h-[1px] bg-[#ff2d2d]/20 my-[12px]" />
            <ScrollView
              style={{ maxHeight: scrollMaxHeight }}
              showsVerticalScrollIndicator
              nestedScrollEnabled
              contentContainerStyle={{ paddingBottom: 12 }}
            >
              <SceneProfileSelector
                profiles={sceneProfiles}
                activeProfileId={activeProfileId}
                onSelectProfile={onApplySceneProfile}
              />
              <SegmentedOptionRow
                title="COLECCIÓN DE FILTROS"
                options={FILTER_COLLECTION_OPTIONS}
                value={filterCollection}
                onSelect={onSelectFilterCollection}
              />
              <SegmentedOptionRow
                title="ILUMINACIÓN"
                options={LIGHTING_OPTIONS}
                value={lightingMode}
                onSelect={handleSelectLighting}
              />
              <SegmentedOptionRow
                title="PANTALLA Y EFECTOS"
                options={HUD_DISPLAY_OPTIONS}
                value={hudDisplayMode}
                onSelect={handleSelectHudDisplay}
              />
              <SegmentedOptionRow
                title="TEMPORIZADOR"
                options={TIMER_OPTIONS}
                value={timerSeconds}
                onSelect={setTimerSeconds}
              />
              <SegmentedOptionRow
                title="CALIDAD DE FOTO"
                options={PHOTO_QUALITY_OPTIONS}
                value={photoQuality}
                onSelect={setPhotoQuality}
              />
              <SegmentedOptionRow<VideoQuality>
                title="CALIDAD DE VIDEO"
                options={VIDEO_QUALITY_OPTIONS}
                value={videoQuality}
                onSelect={setVideoQuality}
              />
              <SettingToggleItem
                title="Voltear Selfie"
                subtitle="Guardar fotos frontales como en un espejo"
                value={mirrorFront}
                onValueChange={setMirrorFront}
              />
            </ScrollView>
          </LinearGradient>
        </Box>
      </Box>
    </Modal>
  );
}

export const DarkSettingsModal = React.memo(DarkSettingsModalImpl);
