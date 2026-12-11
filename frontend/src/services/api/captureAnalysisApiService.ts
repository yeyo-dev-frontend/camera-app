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
  entityId = null,
  entitySide = null,
  shotFraming = null,
  faceEffect = "off",
}: AnalyzeCaptureRequest): Promise<ParanormalReport> {
  const { fileSize, byteSignature } = await extractPhotoSignature(photoUri);
  const payload = {
    filterId,
    filterName,
    intensity,
    showParanormalOverlay,
    fileSize,
    byteSignature,
    entityId,
    entitySide,
    shotFraming,
    faceEffect,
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
  entityId = null,
  entitySide = null,
  shotFraming = null,
  faceEffect = "off",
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
    entityId,
    entitySide,
    shotFraming,
    faceEffect,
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
  const sealCode = `SIGIL-${(active.checksum || "D4RKS1").slice(0, 6)}`;
  const phaseInfo = active.phaseLabel || "UMBRAL ACTIVO";
  const lines = [
    `[${active.caseId}] DIAGNÓSTICO PARANORMAL · RIESGO ${active.threatLevel}`,
    `FASE ESPECTRAL: ${phaseInfo} · SELLO ${sealCode}`,
    `PRESENCIA EMF: ${active.emfReading} | PSICOFONÍA: ${active.frequencyHz} | FRÍO MORTAL: ${active.temperatureDrop}`,
    `ENTIDAD DETECTADA: ${active.anomalyType}`,
    `DICTAMEN FORENSE: ${active.verdict}`,
  ];
  if (active.whisper) {
    lines.push(`SUSURRO CAPTADO: ${active.whisper}`);
  }
  lines.push(`HASH: ${active.checksum} · ARCHIVO FORENSE`);
  return lines.join("\n");
}
