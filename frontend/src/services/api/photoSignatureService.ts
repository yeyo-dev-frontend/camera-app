import { File } from "expo-file-system";

import type { FaceEffectMode } from "../../types/faceDetection";
import type { ParanormalReport, PhotoSignature } from "../../types/paranormal";
import { analyzeCaptureLocally } from "../paranormal/localSpectralAnalyzer";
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

export function buildLocalFallbackReport(
  input: LocalFallbackReportInput,
  now: Date = new Date(),
): ParanormalReport {
  return analyzeCaptureLocally(input, now);
}
