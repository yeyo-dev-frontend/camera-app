import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Modal, ScrollView } from "react-native";

import { GLOW_SHADOWS } from "../../../constants/shadows";
import { useCaptureSpectralScan } from "../../../hooks/paranormal-scan/useCaptureSpectralScan";
import { Box, Img, PressArea } from "../../atoms";
import { ParanormalScannerCard } from "../../molecules/paranormal-report/ParanormalScannerCard";
import { ModalHeaderBar } from "../../molecules/settings-controls/ModalHeaderBar";

export interface PhotoPreviewModalProps {
  readonly photoUri?: string | null;
  readonly filterId?: string;
  readonly filterName?: string;
  readonly intensity?: number;
  readonly showParanormalOverlay?: boolean;
  readonly visible: boolean;
  readonly onClose: () => void;
}

function PhotoPreviewModalImpl({
  photoUri,
  filterId = "abismo",
  filterName = "ABISMO",
  intensity = 1,
  showParanormalOverlay = true,
  visible,
  onClose,
}: PhotoPreviewModalProps) {
  const { report, loading, handleScan, handleShare } = useCaptureSpectralScan({
    photoUri,
    filterId,
    filterName,
    intensity,
    showParanormalOverlay,
  });

  if (!visible || !photoUri) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <PressArea
        className="flex-1 bg-black/90 items-center justify-center p-5"
        onPress={onClose}
      >
        <PressArea
          style={GLOW_SHADOWS.modal}
          className="w-full max-w-[370px] max-h-[90%] rounded-[4px] border border-crimson-500/75 bg-obsidian-900 overflow-hidden"
          onPress={() => {}}
        >
          <LinearGradient
            colors={["#140608", "#070709"]}
            className="px-4 py-3 border-b border-white/10"
          >
            <ModalHeaderBar
              title={`CAPTURA · ${filterName}`}
              onClose={onClose}
              showDot
            />
          </LinearGradient>

          <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
            <Box className="w-full aspect-[3/4] max-h-[420px] bg-black">
              <Img
                source={{ uri: photoUri }}
                className="w-full h-full"
                resizeMode="contain"
              />
            </Box>

            <ParanormalScannerCard
              report={report}
              loading={loading}
              onScan={handleScan}
              onShare={handleShare}
            />
          </ScrollView>
        </PressArea>
      </PressArea>
    </Modal>
  );
}

export const PhotoPreviewModal = React.memo(PhotoPreviewModalImpl);
