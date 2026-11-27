import type {
  SkCanvas,
  SkImage,
  SkPaint,
  SkRect,
} from "@shopify/react-native-skia";

export type FilterCollectionKey = "all" | "espectral" | "ocultista" | "clasica";

export type EdgeColorTriplet = readonly [string, string, string] | string[];

export interface FilterPreset {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly collection?: string;
  readonly accentColor: string;
  readonly dotColor: string;
  readonly colorMatrix: readonly number[] | number[];
  readonly edgeColors: EdgeColorTriplet;
  readonly vignetteColor: string;
  readonly scanlines: boolean;
  readonly chromaticShift: number;
  readonly grainOpacity: number;
  readonly remote?: boolean;
}

export interface ResolvedFilter extends Omit<
  FilterPreset,
  "colorMatrix" | "edgeColors"
> {
  readonly intensity: number;
  readonly colorMatrix: number[];
  readonly edgeColors: string[];
  readonly chromaticRedMatrix: number[] | null;
  readonly chromaticCyanMatrix: number[] | null;
  readonly grainMatrix: number[] | null;
  readonly scanlineOpacity: number;
  readonly scanlineColor: string;
}

export interface FrameGeometry {
  readonly width: number;
  readonly height: number;
  readonly rotation: number;
  readonly mirrored: boolean;
}

export interface DrawPhotoFilterParams {
  readonly canvas: SkCanvas;
  readonly skImage: SkImage;
  readonly srcRect: SkRect;
  readonly dstRect: SkRect;
  readonly outW: number;
  readonly outH: number;
  readonly filter: ResolvedFilter;
  readonly source?: FrameGeometry | null;
  readonly renderBaseImage?: (paint: SkPaint) => boolean;
  readonly onAfterBaseImage?: () => void;
}

export interface BloodColorPalette {
  readonly shadow: string;
  readonly wine: string;
  readonly body: string;
  readonly highlight: string;
  readonly pressed: string;
}

export type BloodAccentVariant = "ring" | "corner" | "underline";
export type HudBracketPosition = "tl" | "tr" | "bl" | "br";
