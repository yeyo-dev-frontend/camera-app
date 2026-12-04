import type { SkImage, SkTypeface } from "@shopify/react-native-skia";

import type { ParanormalReport } from "../../types/paranormal";

export const HORROR_CARD_WIDTH = 1080;
export const HORROR_CARD_HEIGHT = 1560;

export const CARD_MARGIN = 28;
export const CARD_CONTENT_X = 74;
export const CARD_CONTENT_WIDTH = HORROR_CARD_WIDTH - CARD_CONTENT_X * 2;

export const PHOTO_FRAME_RECT = {
  x: CARD_CONTENT_X,
  y: 214,
  width: CARD_CONTENT_WIDTH,
  height: 744,
} as const;

export interface HorrorCardAssets {
  readonly topBanner?: SkImage | null;
  readonly bottomBanner?: SkImage | null;
  readonly handprint?: SkImage | null;
}

export interface HorrorCardTypefaces {
  readonly monoRegular: SkTypeface | null;
  readonly monoMedium: SkTypeface | null;
  readonly sansRegular: SkTypeface | null;
  readonly sansBold: SkTypeface | null;
}

export interface HorrorCardRenderInput {
  readonly report: ParanormalReport;
  readonly filterLabel?: string;
}

export interface CardThreatPalette {
  readonly border: string;
  readonly fill: string;
  readonly text: string;
  readonly bar: string;
  readonly glow: string;
  readonly level: number;
}

const THREAT_PALETTES: Record<string, CardThreatPalette> = {
  CRÍTICO: {
    border: "#ff2b2b",
    fill: "#36040a",
    text: "#ff7878",
    bar: "#ff2b2b",
    glow: "rgba(255, 43, 43, 0.45)",
    level: 4,
  },
  ALTO: {
    border: "#f97316",
    fill: "#2d1004",
    text: "#fdba74",
    bar: "#f97316",
    glow: "rgba(249, 115, 22, 0.38)",
    level: 3,
  },
  MODERADO: {
    border: "#facc15",
    fill: "#261f05",
    text: "#fde047",
    bar: "#facc15",
    glow: "rgba(250, 204, 21, 0.32)",
    level: 2,
  },
  LATENTE: {
    border: "#9ca3af",
    fill: "#18181b",
    text: "#e4e4e7",
    bar: "#a1a1aa",
    glow: "rgba(161, 161, 170, 0.25)",
    level: 1,
  },
};

export function resolveCardThreatPalette(
  threatLevel: string,
): CardThreatPalette {
  return THREAT_PALETTES[threatLevel] ?? THREAT_PALETTES.MODERADO;
}
