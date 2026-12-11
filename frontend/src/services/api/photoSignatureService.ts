import { File } from "expo-file-system";

import {
  pickOfflineHorrorLore,
  resolveOfflineSpectralPhase,
} from "../../constants/offlineHorrorLore";
import type { FaceEffectMode } from "../../types/faceDetection";
import type { ParanormalReport, PhotoSignature } from "../../types/paranormal";
import type {
  EntityAnchorSide,
  ParanormalEntityId,
  ShotFraming,
} from "../../types/paranormalEntity";

export interface LocalFallbackReportInput {
  readonly filterId?: string;
  readonly filterName?: string;
  readonly intensity?: number;
  readonly showParanormalOverlay?: boolean;
  readonly fileSize?: number;
  readonly byteSignature?: string;
  readonly entityId?: ParanormalEntityId | null;
  readonly entitySide?: EntityAnchorSide | null;
  readonly shotFraming?: ShotFraming | null;
  readonly faceEffect?: FaceEffectMode;
}

export async function extractPhotoSignature(
  photoUri?: string | null,
): Promise<PhotoSignature> {
  if (!photoUri || !photoUri.startsWith("file://")) {
    return { fileSize: 0, byteSignature: "d4rks1g0" };
  }
  try {
    const file = new File(photoUri);
    const fileSize = file.size || 0;
    const bytes = await file.bytes();
    if (!bytes || !bytes.length) {
      return { fileSize, byteSignature: "d4rks1g0" };
    }
    const step = Math.max(1, Math.floor(bytes.length / 16));
    let hex = "";
    for (let i = 0; i < bytes.length && hex.length < 32; i += step) {
      hex += bytes[i].toString(16).padStart(2, "0");
    }
    return { fileSize, byteSignature: hex || "d4rks1g0" };
  } catch {
    return { fileSize: 0, byteSignature: "d4rks1g0" };
  }
}

export function buildLocalFallbackReport({
  filterId = "abismo",
  filterName = "ABISMO",
  intensity = 1,
  showParanormalOverlay = true,
  fileSize = 0,
  byteSignature = "d4rks1g0",
  entityId = null,
  entitySide = null,
  faceEffect = "off",
}: LocalFallbackReportInput): ParanormalReport {
  const seedText = `${byteSignature}|${filterId}|${entityId ?? ""}|${entitySide ?? ""}|${faceEffect}`;
  const seed = Array.from(seedText).reduce(
    (acc, ch) => Math.imul(acc ^ ch.charCodeAt(0), 16777619) >>> 0,
    (2166136261 ^ fileSize) >>> 0,
  );
  const overlayBoost = showParanormalOverlay ? 0.9 : 0;
  const emfValue = Number(
    (2.6 + (seed % 52) * 0.12 + intensity * 1.7 + overlayBoost).toFixed(1),
  );
  const freqValue = Number((16.1 + (seed % 40) * 0.18).toFixed(1));
  const tempDrop = Number((-1.6 - (seed % 32) * 0.14).toFixed(1));
  const threatLevel =
    emfValue >= 8.2 ? "CRÍTICO" : emfValue >= 6.2 ? "ALTO" : "MODERADO";
  const lore = pickOfflineHorrorLore({
    filterId,
    seed,
    entityId,
    entitySide,
    faceEffect,
  });

  const codeA = ((seed >>> 16) & 0xffff)
    .toString(16)
    .toUpperCase()
    .padStart(4, "0");
  const codeB = (seed & 0xffff).toString(16).toUpperCase().padStart(4, "0");

  return {
    caseId: `EXP-${codeA}-${codeB}`,
    filterId,
    filterName,
    intensity: Math.round(intensity * 100),
    threatLevel,
    emfReading: `${emfValue.toFixed(1)} mG`,
    frequencyHz: `${freqValue.toFixed(1)} Hz`,
    temperatureDrop: `${tempDrop.toFixed(1)} °C`,
    anomalyType: lore.anomalyType,
    verdict: lore.verdict,
    whisper: lore.whisper,
    phaseLabel: resolveOfflineSpectralPhase(),
    checksum: byteSignature.slice(0, 12).toUpperCase(),
  };
}
