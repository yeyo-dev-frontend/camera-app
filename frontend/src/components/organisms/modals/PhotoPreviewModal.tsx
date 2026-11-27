import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useState } from "react";
import { Modal, ScrollView, Share } from "react-native";

import { GLOW_SHADOWS } from "../../../constants/shadows";
import {
  analyzeCaptureWithBackend,
  requestEvidenceDossier,
} from "../../../services/api/paranormalApiService";
import { hapticsService } from "../../../services/haptics/hapticsService";
import type { ParanormalReport } from "../../../types/paranormal";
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

interface ScanState {
  readonly uri: string | null;
  readonly report: ParanormalReport | null;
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
  const [scanState, setScanState] = useState<ScanState>({
    uri: null,
    report: null,
  });
  const [loadingUri, setLoadingUri] = useState<string | null>(null);

  const report = scanState.uri === photoUri ? scanState.report : null;
  const loading = Boolean(photoUri && loadingUri === photoUri);

  const handleScan = useCallback(async () => {
    if (!photoUri || loading) return;
    hapticsService.mediumImpact();
    setLoadingUri(photoUri);
    try {
      const result = await analyzeCaptureWithBackend({
        photoUri,
        filterId,
        filterName,
        intensity,
        showParanormalOverlay,
      });
      setScanState({ uri: photoUri, report: result });
    } finally {
      setLoadingUri(null);
    }
  }, [
    photoUri,
    filterId,
    filterName,
    intensity,
    showParanormalOverlay,
    loading,
  ]);

  const handleShare = useCallback(async () => {
    if (!photoUri || !report) return;
    hapticsService.selection();
    try {
      const summaryText = await requestEvidenceDossier({
        photoUri,
        filterId,
        filterName,
        intensity,
        showParanormalOverlay,
        report,
      });
      await Share.share({
        message: summaryText,
      });
    } catch {}
  }, [
    photoUri,
    filterId,
    filterName,
    intensity,
    showParanormalOverlay,
    report,
  ]);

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
