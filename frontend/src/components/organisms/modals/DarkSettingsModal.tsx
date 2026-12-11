import {
  VIDEO_QUALITY_OPTIONS,
  type VideoQuality,
} from "../../../services/video/videoCapturePolicy";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Modal, ScrollView, useWindowDimensions } from "react-native";

import { GLOW_SHADOWS } from "../../../constants/shadows";
import {
  FILTER_COLLECTION_OPTIONS,
  PHOTO_QUALITY_OPTIONS,
} from "../../../constants/theme";
import type { PhotoQuality, SceneProfile } from "../../../types/camera";
import type { FilterCollectionKey } from "../../../types/filters";
import { Box, CornerMarks, Paragraph, PressArea } from "../../atoms";
import { ModalHeaderBar } from "../../molecules/settings-controls/ModalHeaderBar";
import { SceneProfileSelector } from "../../molecules/settings-controls/SceneProfileSelector";
import { SegmentedOptionRow } from "../../molecules/settings-controls/SegmentedOptionRow";
import { SettingToggleItem } from "../../molecules/settings-controls/SettingToggleItem";

function SettingsSectionTitle({ title }: { readonly title: string }) {
  return (
    <Paragraph className="text-crimson-500 text-[12px] font-bold tracking-[2px] mt-1 mb-3">
      {title}
    </Paragraph>
  );
}

export interface DarkSettingsModalProps {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly videoQuality: VideoQuality;
  readonly setVideoQuality: (value: VideoQuality) => void;
  readonly photoQuality: PhotoQuality;
  readonly setPhotoQuality: (value: PhotoQuality) => void;
  readonly filterCollection: FilterCollectionKey;
  readonly onSelectFilterCollection: (value: FilterCollectionKey) => void;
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
  videoQuality,
  setVideoQuality,
  photoQuality,
  setPhotoQuality,
  filterCollection,
  onSelectFilterCollection,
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
          className="w-full max-w-[365px] overflow-hidden"
        >
          <LinearGradient
            colors={["#130709", "#08070a", "#050506"]}
            className="px-5 pt-5 pb-4"
          >
            <ModalHeaderBar title="ALTAR DEL RITUAL" onClose={onClose} />
            <Box className="h-[1px] bg-[#ff2d2d]/20 my-[12px]" />
            <ScrollView
              style={{ maxHeight: scrollMaxHeight }}
              showsVerticalScrollIndicator
              nestedScrollEnabled
              contentContainerStyle={{ paddingBottom: 12 }}
            >
              <SettingsSectionTitle title="RITUAL" />
              <SceneProfileSelector
                profiles={sceneProfiles}
                activeProfileId={activeProfileId}
                onSelectProfile={onApplySceneProfile}
              />
              <SegmentedOptionRow
                title="GRIMORIO DE MALDICIONES"
                options={FILTER_COLLECTION_OPTIONS}
                value={filterCollection}
                onSelect={onSelectFilterCollection}
              />
              <SettingToggleItem
                title="Manos fantasmales"
                subtitle="Muestra la huella paranormal sobre la foto"
                value={showParanormalOverlay}
                onValueChange={setShowParanormalOverlay}
              />
              <SettingToggleItem
                title="Guías del visor"
                subtitle="Esquinas y retícula para encuadrar"
                value={showGuides}
                onValueChange={setShowGuides}
              />
              <SettingToggleItem
                title="Reflejo del espejo maldito"
                subtitle="Guardar las selfies como en un espejo"
                value={mirrorFront}
                onValueChange={setMirrorFront}
              />
              <SettingsSectionTitle title="CALIDAD" />
              <SegmentedOptionRow
                title="NITIDEZ DEL ALMA (FOTO)"
                options={PHOTO_QUALITY_OPTIONS}
                value={photoQuality}
                onSelect={setPhotoQuality}
              />
              <SegmentedOptionRow<VideoQuality>
                title="NITIDEZ DE LA GRABACIÓN (VIDEO)"
                options={VIDEO_QUALITY_OPTIONS}
                value={videoQuality}
                onSelect={setVideoQuality}
              />
            </ScrollView>
          </LinearGradient>
          <CornerMarks active fourCorners size={16} thickness={2} />
        </Box>
      </Box>
    </Modal>
  );
}

export const DarkSettingsModal = React.memo(DarkSettingsModalImpl);
