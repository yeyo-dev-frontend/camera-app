import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useMemo } from "react";
import { Modal, ScrollView } from "react-native";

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
  SegmentedOption,
  TimerSeconds,
} from "../../../types/camera";
import type { FilterCollectionKey } from "../../../types/filters";
import { Box, PressArea } from "../../atoms";
import { ModalHeaderBar } from "../../molecules/settings-controls/ModalHeaderBar";
import { SceneProfileSelector } from "../../molecules/settings-controls/SceneProfileSelector";
import { SegmentedOptionRow } from "../../molecules/settings-controls/SegmentedOptionRow";
import { SettingToggleItem } from "../../molecules/settings-controls/SettingToggleItem";

type LightingMode = "off" | "auto" | "flash" | "torch";
type HudDisplayMode = "full" | "filters" | "clean";

const LIGHTING_OPTIONS: readonly SegmentedOption<LightingMode>[] = [
  { key: "off", label: "APAGADA" },
  { key: "auto", label: "AUTO" },
  { key: "flash", label: "FLASH" },
  { key: "torch", label: "LINTERNA" },
];

const HUD_DISPLAY_OPTIONS: readonly SegmentedOption<HudDisplayMode>[] = [
  { key: "full", label: "COMPLETO" },
  { key: "filters", label: "SOLO FILTROS" },
  { key: "clean", label: "LIMPIO" },
];

export interface DarkSettingsModalProps {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly flash: FlashMode;
  readonly setFlash: (value: FlashMode) => void;
  readonly enableTorch: boolean;
  readonly setEnableTorch: (value: boolean) => void;
  readonly timerSeconds: TimerSeconds;
  readonly setTimerSeconds: (value: TimerSeconds) => void;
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
  // Unifica Flash + Linterna en un solo control ("ILUMINACIÓN")
  const lightingMode = useMemo<LightingMode>(() => {
    if (enableTorch) return "torch";
    if (flash === "on") return "flash";
    if (flash === "auto") return "auto";
    return "off";
  }, [enableTorch, flash]);

  const handleSelectLighting = useCallback(
    (mode: LightingMode) => {
      const nextTorch = mode === "torch";
      const nextFlash: FlashMode =
        mode === "flash" ? "on" : mode === "auto" ? "auto" : "off";
      if (flash !== nextFlash) setFlash(nextFlash);
      if (enableTorch !== nextTorch) setEnableTorch(nextTorch);
    },
    [flash, enableTorch, setFlash, setEnableTorch],
  );

  // Unifica Barra de filtros + Presencia paranormal + Mira/Guías en "PANTALLA Y EFECTOS"
  const hudDisplayMode = useMemo<HudDisplayMode>(() => {
    if (showFilterBar && (showParanormalOverlay || showGuides)) return "full";
    if (showFilterBar) return "filters";
    return "clean";
  }, [showFilterBar, showParanormalOverlay, showGuides]);

  const handleSelectHudDisplay = useCallback(
    (mode: HudDisplayMode) => {
      const nextBar = mode !== "clean";
      const nextExtras = mode === "full";
      if (showFilterBar !== nextBar) setShowFilterBar(nextBar);
      if (showParanormalOverlay !== nextExtras)
        setShowParanormalOverlay(nextExtras);
      if (showGuides !== nextExtras) setShowGuides(nextExtras);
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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <PressArea
        className="flex-1 bg-black/80 items-center justify-center p-[20px]"
        onPress={onClose}
      >
        <PressArea
          style={GLOW_SHADOWS.sheet}
          className="w-full max-w-[365px] max-h-[86%] rounded-[4px] border border-[#dc1c1c]/65 overflow-hidden"
          onPress={() => {}}
        >
          <LinearGradient
            colors={["#130709", "#08070a", "#050506"]}
            className="p-5"
          >
            <ModalHeaderBar title="AJUSTES RÁPIDOS" onClose={onClose} />
            <Box className="h-[1px] bg-[#ff2d2d]/20 my-[12px]" />
            <ScrollView showsVerticalScrollIndicator={false}>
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
              <SettingToggleItem
                title="Voltear Selfie"
                subtitle="Guardar fotos frontales como en un espejo"
                value={mirrorFront}
                onValueChange={setMirrorFront}
              />
            </ScrollView>
          </LinearGradient>
        </PressArea>
      </PressArea>
    </Modal>
  );
}

export const DarkSettingsModal = React.memo(DarkSettingsModalImpl);
