import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Modal, ScrollView, useWindowDimensions } from "react-native";

import { GLOW_SHADOWS } from "../../../constants/shadows";
import { useCaptureSpectralScan } from "../../../hooks/paranormal-scan/useCaptureSpectralScan";
import type { FaceEffectMode } from "../../../types/faceDetection";
import type {
  EntityAnchorSide,
  ParanormalEntityId,
  ShotFraming,
} from "../../../types/paranormalEntity";
import { Box, CornerMarks, Img, PressArea } from "../../atoms";
import { HorrorCardPreviewView } from "../../molecules/paranormal-report/HorrorCardPreviewView";
import { ParanormalScannerCard } from "../../molecules/paranormal-report/ParanormalScannerCard";
import { ModalHeaderBar } from "../../molecules/settings-controls/ModalHeaderBar";

export interface PhotoPreviewModalProps {
  readonly photoUri?: string | null;
  readonly filterId?: string;
  readonly filterName?: string;
  readonly intensity?: number;
  readonly showParanormalOverlay?: boolean;
  readonly entityId?: ParanormalEntityId | null;
  readonly entitySide?: EntityAnchorSide | null;
  readonly shotFraming?: ShotFraming | null;
  readonly faceEffect?: FaceEffectMode;
  readonly visible: boolean;
  readonly onClose: () => void;
}

function PhotoPreviewModalImpl({
  photoUri,
  filterId = "abismo",
  filterName = "ABISMO",
  intensity = 1,
  showParanormalOverlay = true,
  entityId = null,
  entitySide = null,
  shotFraming = null,
  faceEffect = "off",
  visible,
  onClose,
}: PhotoPreviewModalProps) {
  const { height: windowHeight } = useWindowDimensions();

  const {
    report,
    loading,
    sharing,
    cardUri,
    cardPreviewVisible,
    savingCard,
    handleScan,
    handleShare,
    handlePreviewCard,
    handleCloseCardPreview,
    handleSaveCard,
  } = useCaptureSpectralScan({
    photoUri,
    filterId,
    filterName,
    intensity,
    showParanormalOverlay,
    entityId,
    entitySide,
    shotFraming,
    faceEffect,
  });

  if (!visible || !photoUri) return null;

  const showingCard = Boolean(cardPreviewVisible && cardUri);
  const scrollMaxHeight = Math.max(360, Math.round(windowHeight * 0.78));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={showingCard ? handleCloseCardPreview : onClose}
    >
      <Box className="flex-1 items-center justify-center p-5">
        <PressArea
          className="absolute inset-0 bg-black/90"
          onPress={onClose}
          accessibilityLabel="Cerrar diagnóstico"
        />
        <Box
          style={GLOW_SHADOWS.modal}
          className="w-full max-w-[370px] bg-obsidian-900 overflow-hidden"
        >
          <LinearGradient
            colors={["#140608", "#070709"]}
            className="px-4 py-3 border-b border-white/10"
          >
            <ModalHeaderBar
              title={
                showingCard ? "EXPEDIENTE MALDITO" : "DIAGNÓSTICO DE CAPTURA"
              }
              onClose={showingCard ? handleCloseCardPreview : onClose}
              showDot
            />
          </LinearGradient>

          {showingCard && cardUri ? (
            <HorrorCardPreviewView
              cardUri={cardUri}
              sharing={sharing}
              saving={savingCard}
              onBack={handleCloseCardPreview}
              onSave={handleSaveCard}
              onShare={handleShare}
            />
          ) : (
            <ScrollView
              style={{ maxHeight: scrollMaxHeight }}
              bounces={false}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              <Box
                className={`w-full bg-black items-center justify-center ${
                  report ? "h-[285px]" : "aspect-[3/4] max-h-[420px]"
                }`}
              >
                <Img
                  source={{ uri: photoUri }}
                  className="w-full h-full"
                  resizeMode="contain"
                />
              </Box>

              <ParanormalScannerCard
                report={report}
                loading={loading}
                sharing={sharing}
                onScan={handleScan}
                onShare={handleShare}
                onPreviewCard={handlePreviewCard}
              />
            </ScrollView>
          )}
          <CornerMarks active fourCorners size={16} thickness={2} />
        </Box>
      </Box>
    </Modal>
  );
}

export const PhotoPreviewModal = React.memo(PhotoPreviewModalImpl);
