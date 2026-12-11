import type { ImageSourcePropType } from "react-native";

import type {
  CameraMode,
  PhotoQuality,
  PhotoQualityConfigItem,
  SceneProfile,
  SegmentedOption,
  TimerSeconds,
} from "../types/camera";
import type { FilterCollectionKey } from "../types/filters";
import type { ParanormalEntityId } from "../types/paranormalEntity";

export interface HorrorAssetsMap {
  readonly shutterLens: ImageSourcePropType;
  readonly topBanner: ImageSourcePropType;
  readonly bottomBanner: ImageSourcePropType;
  readonly ghostHandprint: ImageSourcePropType;
  readonly facePossessed: ImageSourcePropType;
  readonly faceSmile: ImageSourcePropType;
  readonly faceWraith: ImageSourcePropType;
}

export const HORROR_ASSETS: HorrorAssetsMap = {
  shutterLens: require("../../assets/horror-shutter.png"),
  topBanner: require("../../assets/horror-top.png"),
  bottomBanner: require("../../assets/horror-bottom.png"),
  ghostHandprint: require("../../assets/horror-handprint.png"),
  facePossessed: require("../../assets/horror-face-possessed.png"),
  faceSmile: require("../../assets/horror-face-smile.png"),
  faceWraith: require("../../assets/horror-face-wraith.png"),
};

export const HORROR_ENTITY_ASSETS: Record<ParanormalEntityId, number> = {
  watcher_shoulder: require("../../assets/entities/entity-watcher-shoulder.png"),
  doorway_lurker: require("../../assets/entities/entity-doorway-lurker.png"),
  passing_wraith: require("../../assets/entities/entity-passing-wraith.png"),
  tall_shadow_man: require("../../assets/entities/entity-tall-shadow-man.png"),
  ceiling_crawler: require("../../assets/entities/entity-ceiling-crawler.png"),
  reaching_hands: require("../../assets/entities/entity-reaching-hands.png"),
  bloody_handprint: require("../../assets/horror-handprint.png"),
};

export interface HorrorFontAssetsMap {
  readonly monoRegular: number;
  readonly monoMedium: number;
  readonly sansRegular: number;
  readonly sansBold: number;
}

export const HORROR_FONT_ASSETS: HorrorFontAssetsMap = {
  monoRegular: require("../../assets/fonts/jetbrains_mono_regular.ttf"),
  monoMedium: require("../../assets/fonts/jetbrains_mono_medium.ttf"),
  sansRegular: require("../../assets/fonts/inter_regular.ttf"),
  sansBold: require("../../assets/fonts/inter_bold.ttf"),
};

export const CAMERA_MODES: {
  readonly PICTURE: CameraMode;
  readonly VIDEO: CameraMode;
} = {
  PICTURE: "picture",
  VIDEO: "video",
};

export const TIMER_OPTIONS: readonly SegmentedOption<TimerSeconds>[] = [
  { key: 0, label: "YA" },
  { key: 3, label: "3 LATIDOS" },
  { key: 5, label: "5 LATIDOS" },
];

export const PHOTO_QUALITY_OPTIONS: readonly SegmentedOption<PhotoQuality>[] = [
  { key: "standard", label: "BRUMA" },
  { key: "high", label: "NÍTIDA" },
  { key: "max", label: "REVELACIÓN" },
];

export const FILTER_COLLECTION_OPTIONS: readonly SegmentedOption<FilterCollectionKey>[] =
  [
    { key: "all", label: "TODO EL GRIMORIO" },
    { key: "espectral", label: "ESPECTRAL" },
    { key: "ocultista", label: "OCULTISTA" },
    { key: "clasica", label: "LO ESENCIAL" },
  ];

export const PHOTO_QUALITY_CONFIG: Record<
  PhotoQuality,
  PhotoQualityConfigItem
> = {
  standard: { sensorQuality: 0.82, maxDimension: 1600, jpegQuality: 85 },
  high: { sensorQuality: 0.92, maxDimension: 2048, jpegQuality: 92 },
  max: { sensorQuality: 1.0, maxDimension: 3072, jpegQuality: 97 },
};

export const DEFAULT_SCENE_PROFILES: SceneProfile[] = [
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

export const MODE_SWITCH_DELAY_MS = 450;
export const TOAST_DURATION_MS = 2200;
