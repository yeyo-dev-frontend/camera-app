import type { FaceEffectMode } from "../types/faceDetection";

export interface FaceEffectOption {
  readonly mode: FaceEffectMode;
  readonly label: string;
}

export const FACE_EFFECT_OPTIONS: readonly FaceEffectOption[] = [
  { mode: "off", label: "OFF" },
  { mode: "possessed", label: "POSEÍDO" },
  { mode: "smile", label: "SONRISA" },
  { mode: "wraith", label: "ESPECTRO" },
];

export function getFaceEffectLabel(mode: FaceEffectMode): string | null {
  switch (mode) {
    case "possessed":
      return "POSEÍDO";
    case "smile":
      return "SONRISA";
    case "wraith":
      return "ESPECTRO";
    case "off":
    default:
      return null;
  }
}

export function formatFaceEffectBadge(mode: FaceEffectMode): string {
  return getFaceEffectLabel(mode) ?? "ROSTRO";
}

export function buildPhotoCaptureFeedback(params: {
  readonly filterId: string;
  readonly filterName: string;
  readonly filterIntensity: number;
  readonly faceEffect: FaceEffectMode;
}): { readonly captureLabel: string; readonly toastMessage: string } {
  const { filterId, filterName, filterIntensity, faceEffect } = params;
  const faceLabel = getFaceEffectLabel(faceEffect);

  if (filterId === "original") {
    return {
      captureLabel: faceLabel ?? filterName,
      toastMessage: faceLabel
        ? `${faceLabel} FACIAL GUARDADO`
        : "FOTO ORIGINAL GUARDADA",
    };
  }

  return {
    captureLabel: faceLabel
      ? `${filterName} · ${faceLabel}`
      : `${filterName} ${Math.round(filterIntensity * 100)}%`,
    toastMessage: faceLabel
      ? `${filterName} + ${faceLabel} GUARDADO`
      : `FILTRO ${filterName} GUARDADO`,
  };
}
