import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Modal, ScrollView } from "react-native";

import { GLOW_SHADOWS } from "../../../constants/shadows";
import {
  EXPOSURE_OPTIONS,
  FILTER_COLLECTION_OPTIONS,
  PHOTO_QUALITY_OPTIONS,
  TIMER_OPTIONS,
  ZOOM_OPTIONS,
} from "../../../constants/theme";
import type {
  FlashMode,
  PhotoQuality,
  SceneProfile,
  TimerSeconds,
} from "../../../types/camera";
import type { FilterCollectionKey } from "../../../types/filters";
import { Box, PressArea } from "../../atoms";
import { FlashSelectorRow } from "../../molecules/settings-controls/FlashSelectorRow";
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
  readonly photoQuality: PhotoQuality;
  readonly setPhotoQuality: (value: PhotoQuality) => void;
  readonly zoom: number;
  readonly setZoom: (value: number) => void;
  readonly exposureBias: number;
  readonly setExposureBias: (value: number) => void;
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
  zoom,
  setZoom,
  exposureBias,
  setExposureBias,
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
          className="w-full max-w-[365px] max-h-[85%] rounded-[4px] border border-[#dc1c1c]/65 overflow-hidden"
          onPress={() => {}}
        >
          <LinearGradient
            colors={["#130709", "#08070a", "#050506"]}
            className="p-5"
          >
            <ModalHeaderBar title="AJUSTES DE CÁMARA" onClose={onClose} />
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
              <FlashSelectorRow flash={flash} setFlash={setFlash} />
              <SegmentedOptionRow
                title="ZOOM ÓPTICO / DIGITAL"
                options={ZOOM_OPTIONS}
                value={zoom}
                onSelect={setZoom}
              />
              <SegmentedOptionRow
                title="COMPENSACIÓN EXPOSICIÓN (EV)"
                options={EXPOSURE_OPTIONS}
                value={exposureBias}
                onSelect={setExposureBias}
              />
              <SegmentedOptionRow
                title="TEMPORIZADOR"
                options={TIMER_OPTIONS}
                value={timerSeconds}
                onSelect={setTimerSeconds}
              />
              <SegmentedOptionRow
                title="CALIDAD DE CAPTURA"
                options={PHOTO_QUALITY_OPTIONS}
                value={photoQuality}
                onSelect={setPhotoQuality}
              />
              <SettingToggleItem
                title="Luz Continua"
                subtitle="Iluminar la escena en la oscuridad"
                value={enableTorch}
                onValueChange={setEnableTorch}
              />
              <SettingToggleItem
                title="Selector de Filtros"
                subtitle="Mostrar barra de filtros en el visor"
                value={showFilterBar}
                onValueChange={setShowFilterBar}
              />
              <SettingToggleItem
                title="Presencia Paranormal"
                subtitle="Rastro espectral en visor y capturas"
                value={showParanormalOverlay}
                onValueChange={setShowParanormalOverlay}
              />
              <SettingToggleItem
                title="Mira y Guías"
                subtitle="Retícula central y marcos de encuadre"
                value={showGuides}
                onValueChange={setShowGuides}
              />
              <SettingToggleItem
                title="Espejo Frontal"
                subtitle="Voltear selfies horizontalmente"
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
