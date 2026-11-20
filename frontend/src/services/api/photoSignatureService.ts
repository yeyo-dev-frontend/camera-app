import { File } from "expo-file-system";

import type { ParanormalReport, PhotoSignature } from "../../types/paranormal";

export interface LocalFallbackReportInput {
  readonly filterId?: string;
  readonly filterName?: string;
  readonly intensity?: number;
  readonly fileSize?: number;
  readonly byteSignature?: string;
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
  fileSize = 0,
  byteSignature = "d4rks1g0",
}: LocalFallbackReportInput): ParanormalReport {
  const seed = byteSignature
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), fileSize % 97);
  const emfValue = Number(
    (2.4 + (seed % 55) * 0.12 + intensity * 1.8).toFixed(1),
  );
  const freqValue = Number((16.1 + (seed % 40) * 0.18).toFixed(1));
  const tempDrop = Number((-1.5 - (seed % 30) * 0.14).toFixed(1));

  return {
    caseId: `EXP-${((seed % 9000) + 1000).toString(16).toUpperCase()}-${filterId.slice(0, 6).toUpperCase()}`,
    filterId,
    filterName,
    intensity: Math.round(intensity * 100),
    threatLevel: emfValue >= 6.5 ? "ALTO" : "MODERADO",
    emfReading: `${emfValue.toFixed(1)} mG`,
    frequencyHz: `${freqValue.toFixed(1)} Hz`,
    temperatureDrop: `${tempDrop.toFixed(1)} °C`,
    anomalyType: "Alteración lumínica en zonas de penumbra",
    verdict:
      "Se detectan fluctuaciones electromagnéticas residuales y compresión anómala en las sombras del encuadre.",
    checksum: byteSignature.slice(0, 12).toUpperCase(),
  };
}
