import type {
  AnalyzeCaptureRequest,
  ParanormalReport,
} from "../../types/paranormal";
import { fetchJsonWithTimeout } from "./httpClient";
import {
  buildLocalFallbackReport,
  extractPhotoSignature,
} from "./photoSignatureService";

interface EvidenceDossierApiResponse {
  readonly summaryText?: string;
}

export async function analyzeCaptureWithBackend({
  photoUri,
  filterId = "abismo",
  filterName = "ABISMO",
  intensity = 1,
  showParanormalOverlay = true,
}: AnalyzeCaptureRequest): Promise<ParanormalReport> {
  const { fileSize, byteSignature } = await extractPhotoSignature(photoUri);
  const payload = {
    filterId,
    filterName,
    intensity,
    showParanormalOverlay,
    fileSize,
    byteSignature,
  };

  try {
    return await fetchJsonWithTimeout<ParanormalReport>(
      "/api/analyze-capture",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  } catch {
    return buildLocalFallbackReport(payload);
  }
}

export async function requestEvidenceDossier({
  photoUri,
  filterId = "abismo",
  filterName = "ABISMO",
  intensity = 1,
  showParanormalOverlay = true,
  report = null,
}: AnalyzeCaptureRequest): Promise<string> {
  const { fileSize, byteSignature } = await extractPhotoSignature(photoUri);
  const payload = {
    filterId,
    filterName,
    intensity,
    showParanormalOverlay,
    fileSize,
    byteSignature,
  };

  try {
    const dossier = await fetchJsonWithTimeout<EvidenceDossierApiResponse>(
      "/api/evidence-dossier",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
    if (dossier?.summaryText) return dossier.summaryText;
  } catch {}

  const active = report || buildLocalFallbackReport(payload);
  return [
    `[${active.caseId}] ACTIVIDAD ${active.threatLevel}`,
    `FILTRO: ${active.filterName}`,
    `CAMPO EMF: ${active.emfReading} | FRECUENCIA: ${active.frequencyHz} | TEMPERATURA: ${active.temperatureDrop}`,
    `ANOMALÍA: ${active.anomalyType}`,
    `DICTAMEN: ${active.verdict}`,
  ].join("\n");
}
