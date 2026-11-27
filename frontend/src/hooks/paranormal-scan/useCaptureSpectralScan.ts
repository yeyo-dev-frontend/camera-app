import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Share } from "react-native";

import {
  analyzeCaptureWithBackend,
  requestEvidenceDossier,
} from "../../services/api/paranormalApiService";
import { hapticsService } from "../../services/haptics/hapticsService";
import type { ParanormalReport } from "../../types/paranormal";

interface ScanState {
  readonly uri: string | null;
  readonly report: ParanormalReport | null;
}

export interface UseCaptureSpectralScanParams {
  readonly photoUri?: string | null;
  readonly filterId: string;
  readonly filterName: string;
  readonly intensity: number;
  readonly showParanormalOverlay: boolean;
}

export interface UseCaptureSpectralScanResult {
  readonly report: ParanormalReport | null;
  readonly loading: boolean;
  readonly handleScan: () => Promise<void>;
  readonly handleShare: () => Promise<void>;
}

export function useCaptureSpectralScan({
  photoUri,
  filterId,
  filterName,
  intensity,
  showParanormalOverlay,
}: UseCaptureSpectralScanParams): UseCaptureSpectralScanResult {
  const [scanState, setScanState] = useState<ScanState>({
    uri: null,
    report: null,
  });
  const [loadingUri, setLoadingUri] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const scanReqIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const report = scanState.uri === photoUri ? scanState.report : null;
  const loading = Boolean(photoUri && loadingUri === photoUri);

  const handleScan = useCallback(async () => {
    if (!photoUri || loading) return;
    const reqId = ++scanReqIdRef.current;
    const targetUri = photoUri;
    hapticsService.mediumImpact();
    setLoadingUri(targetUri);
    try {
      const result = await analyzeCaptureWithBackend({
        photoUri: targetUri,
        filterId,
        filterName,
        intensity,
        showParanormalOverlay,
      });
      if (!mountedRef.current || scanReqIdRef.current !== reqId) return;
      setScanState({ uri: targetUri, report: result });
    } finally {
      if (mountedRef.current && scanReqIdRef.current === reqId) {
        setLoadingUri(null);
      }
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
      await Share.share({ message: summaryText });
    } catch (error) {
      console.warn("Error al compartir informe espectral:", error);
      Alert.alert(
        "No se pudo compartir",
        "Intenta compartir el informe espectral nuevamente.",
      );
    }
  }, [
    photoUri,
    filterId,
    filterName,
    intensity,
    showParanormalOverlay,
    report,
  ]);

  return { report, loading, handleScan, handleShare };
}
