import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";

import { analyzeCaptureWithBackend } from "../../services/api/paranormalApiService";
import { hapticsService } from "../../services/haptics/hapticsService";
import type {
  CaptureSpectralScanParams,
  ParanormalReport,
} from "../../types/paranormal";
import { useEvidenceCardActions } from "./useEvidenceCardActions";

export type UseCaptureSpectralScanParams = CaptureSpectralScanParams;

export interface UseCaptureSpectralScanResult {
  readonly report: ParanormalReport | null;
  readonly loading: boolean;
  readonly sharing: boolean;
  readonly cardUri: string | null;
  readonly cardPreviewVisible: boolean;
  readonly savingCard: boolean;
  readonly handleScan: () => Promise<void>;
  readonly handleShare: () => Promise<void>;
  readonly handlePreviewCard: () => Promise<void>;
  readonly handleCloseCardPreview: () => void;
  readonly handleSaveCard: () => Promise<void>;
}

export function useCaptureSpectralScan({
  photoUri,
  filterId,
  filterName,
  intensity,
  showParanormalOverlay,
  entityId = null,
  entitySide = null,
  shotFraming = null,
  faceEffect = "off",
}: UseCaptureSpectralScanParams): UseCaptureSpectralScanResult {
  const params = useMemo(
    () => ({
      photoUri,
      filterId,
      filterName,
      intensity,
      showParanormalOverlay,
      entityId,
      entitySide,
      shotFraming,
      faceEffect,
    }),
    [
      photoUri,
      filterId,
      filterName,
      intensity,
      showParanormalOverlay,
      entityId,
      entitySide,
      shotFraming,
      faceEffect,
    ],
  );
  const key = JSON.stringify(params);
  const [scan, setScan] = useState<{
    key: string;
    report: ParanormalReport;
  } | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [selectionKey, setSelectionKey] = useState(key);
  if (selectionKey !== key) {
    setSelectionKey(key);
    setLoadingKey(null);
  }
  const generation = useRef(0);
  const activeScan = useRef<string | null>(null);
  const invalidateScan = useCallback(() => {
    generation.current++;
    activeScan.current = null;
  }, []);

  useEffect(() => {
    // Invalidate pending work on selection changes and effect replay/unmount.
    invalidateScan();
    return invalidateScan;
  }, [key, invalidateScan]);

  const report = scan?.key === key ? scan.report : null;
  const cardActions = useEvidenceCardActions(params, report);
  const handleScan = useCallback(async () => {
    if (!photoUri || activeScan.current === key) return;
    const request = ++generation.current;
    activeScan.current = key;
    setLoadingKey(key);
    hapticsService.mediumImpact();
    try {
      const result = await analyzeCaptureWithBackend(params);
      if (generation.current === request) setScan({ key, report: result });
    } catch (error) {
      console.warn("Error al analizar captura:", error);
      if (generation.current === request)
        Alert.alert(
          "No se pudo analizar",
          "Intenta analizar la fotografía nuevamente.",
        );
    } finally {
      if (generation.current === request) {
        activeScan.current = null;
        setLoadingKey(null);
      }
    }
  }, [photoUri, key, params]);

  return {
    report,
    loading: Boolean(photoUri && loadingKey === key),
    handleScan,
    ...cardActions,
  };
}
