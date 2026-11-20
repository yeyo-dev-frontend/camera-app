import type { CameraSceneProfile, CameraSettings } from "../types/domain.ts";

export const DEFAULT_CAMERA_SETTINGS: Readonly<CameraSettings> = {
  flash: "off",
  enableTorch: false,
  timerSeconds: 0,
  photoQuality: "high",
  zoom: 1,
  exposureBias: 0,
  showFilterBar: true,
  showParanormalOverlay: true,
  showGuides: true,
  mirrorFront: true,
  activeProfileId: "exploracion",
};

export const CAMERA_SCENE_PROFILES: readonly CameraSceneProfile[] = [
  {
    id: "exploracion",
    label: "EXPLORACIÓN",
    description: "Equilibrio nocturno con guías y sello activo",
    settings: {
      flash: "off",
      enableTorch: false,
      photoQuality: "high",
      showFilterBar: true,
      showParanormalOverlay: true,
      showGuides: true,
      recommendedFilterId: "abismo",
      recommendedIntensity: 0.9,
    },
  },
  {
    id: "retrato_nocturno",
    label: "RETRATO",
    description: "Máxima nitidez y atmósfera carmesí sin retícula",
    settings: {
      flash: "auto",
      enableTorch: false,
      photoQuality: "max",
      showFilterBar: true,
      showParanormalOverlay: false,
      showGuides: false,
      recommendedFilterId: "sangre",
      recommendedIntensity: 0.8,
    },
  },
  {
    id: "cinta_90s",
    label: "CRÓNICA 90s",
    description: "Estética analógica con textura VHS y atmósfera densa",
    settings: {
      flash: "off",
      enableTorch: false,
      photoQuality: "standard",
      showFilterBar: true,
      showParanormalOverlay: true,
      showGuides: true,
      recommendedFilterId: "vhs",
      recommendedIntensity: 1,
    },
  },
  {
    id: "estudio",
    label: "LIMPIO",
    description: "Visor despejado y captura en máxima resolución",
    settings: {
      flash: "off",
      enableTorch: false,
      photoQuality: "max",
      showFilterBar: false,
      showParanormalOverlay: false,
      showGuides: false,
      recommendedFilterId: "noir",
      recommendedIntensity: 0.75,
    },
  },
];
