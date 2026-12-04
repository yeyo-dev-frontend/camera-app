import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";

import { requestEvidenceDossier } from "../../services/api/paranormalApiService";
import { hapticsService } from "../../services/haptics/hapticsService";
import {
  createEvidenceCardCache,
  type EvidenceCardLease,
} from "../../services/horror-card/evidenceCardCache";
import { generateHorrorEvidenceCard } from "../../services/horror-card/horrorCardService";
import {
  saveHorrorCardToGallery,
  shareHorrorEvidenceCard,
  SharingUnavailableError,
} from "../../services/sharing/shareHorrorCard";
import { deleteTempFileQuietly } from "../../services/skia-photo/skiaDataLoader";
import type { ParanormalReport } from "../../types/paranormal";
import type { UseCaptureSpectralScanParams } from "./useCaptureSpectralScan";

type CardAction = "preview" | "save" | "share";

export function useEvidenceCardActions(
  params: UseCaptureSpectralScanParams,
  report: ParanormalReport | null,
) {
  const { photoUri, filterName, intensity } = params;
  const key =
    photoUri && report
      ? JSON.stringify([photoUri, report, filterName, intensity])
      : null;
  const cache = useMemo(
    () => createEvidenceCardCache(deleteTempFileQuietly),
    [],
  );
  const currentKey = useRef<string | null>(null);
  const actionLock = useRef(false);
  const mounted = useRef(false);
  const [action, setAction] = useState<CardAction | null>(null);
  const [card, setCard] = useState<{ key: string; uri: string } | null>(null);
  const [previewKey, setPreviewKey] = useState<string | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    currentKey.current = key;
    cache.select(key);
    return () => {
      currentKey.current = null;
      cache.select(null);
    };
  }, [cache, key]);

  const runAction = useCallback(
    async (kind: CardAction) => {
      if (
        !photoUri ||
        !report ||
        !key ||
        actionLock.current ||
        currentKey.current !== key
      )
        return;
      actionLock.current = true;
      setAction(kind);
      hapticsService.selection();
      let lease: EvidenceCardLease | null = null;
      const isCurrent = () => mounted.current && currentKey.current === key;
      try {
        const [cardResult, dossierResult] = await Promise.allSettled([
          cache.acquire(key, () =>
            generateHorrorEvidenceCard({
              photoUri,
              report,
              filterLabel: `FILTRO · ${filterName} (${Math.round(intensity * 100)}%)`,
            }),
          ),
          kind === "share"
            ? requestEvidenceDossier({ ...params, report })
            : Promise.resolve(null),
        ]);
        if (cardResult.status === "fulfilled") lease = cardResult.value;
        if (cardResult.status === "rejected") throw cardResult.reason;
        if (dossierResult.status === "rejected") throw dossierResult.reason;
        if (!lease || !isCurrent()) return;
        setCard({ key, uri: lease.uri });
        if (kind === "preview") {
          setPreviewKey(key);
        } else if (kind === "save") {
          const saved = await saveHorrorCardToGallery(lease.uri);
          if (saved && isCurrent())
            Alert.alert(
              "Tarjeta guardada",
              "La tarjeta de evidencia paranormal se guardó en tu galería.",
            );
        } else {
          const outcome = await shareHorrorEvidenceCard({
            cardUri: lease.uri,
            summaryText: dossierResult.value ?? "",
            caseId: report.caseId,
          });
          if (outcome === "saved_and_text" && isCurrent()) {
            Alert.alert(
              "Tarjeta guardada en galería",
              "La tarjeta de horror se guardó en tu galería. Puedes adjuntarla al informe desde ahí.",
            );
          }
        }
      } catch (error) {
        console.warn("Error en tarjeta espectral:", error);
        if (isCurrent())
          Alert.alert(
            "No se pudo preparar la tarjeta",
            error instanceof SharingUnavailableError
              ? error.message
              : "Intenta generar, guardar o compartir la tarjeta nuevamente.",
          );
      } finally {
        lease?.release();
        actionLock.current = false;
        if (mounted.current) setAction(null);
      }
    },
    [photoUri, report, key, cache, filterName, intensity, params],
  );

  const cardUri = card?.key === key ? (card?.uri ?? null) : null;
  return {
    sharing: action === "preview" || action === "share",
    savingCard: action === "save",
    cardUri,
    cardPreviewVisible: Boolean(key && cardUri && previewKey === key),
    handlePreviewCard: useCallback(() => runAction("preview"), [runAction]),
    handleSaveCard: useCallback(() => runAction("save"), [runAction]),
    handleShare: useCallback(() => runAction("share"), [runAction]),
    handleCloseCardPreview: useCallback(() => setPreviewKey(null), []),
  };
}
