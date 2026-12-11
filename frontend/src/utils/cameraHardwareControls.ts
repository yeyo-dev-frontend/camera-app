export const MIN_ZOOM_FACTOR = 1;
export const MAX_ZOOM_FACTOR = 5;
export const ZOOM_STEP = 0.5;
export const ZOOM_PRESETS: readonly number[] = [1, 2, 3, 5];

export const MIN_EXPOSURE_BIAS = -2;
export const MAX_EXPOSURE_BIAS = 2;
export const EXPOSURE_STEP = 0.5;
export const EXPOSURE_PRESETS: readonly number[] = [-2, -1, 0, 1, 2];

export interface NativeZoomBounds {
  readonly minZoom?: number;
  readonly maxZoom?: number;
}

export interface NativeExposureBounds {
  readonly supportsExposureBias?: boolean;
  readonly minExposureBias?: number;
  readonly maxExposureBias?: number;
}

export function clampZoomFactor(
  value: number,
  min: number = MIN_ZOOM_FACTOR,
  max: number = MAX_ZOOM_FACTOR,
): number {
  if (!Number.isFinite(value)) return MIN_ZOOM_FACTOR;
  const safeMin = Number.isFinite(min) && min > 0 ? min : MIN_ZOOM_FACTOR;
  const safeMax =
    Number.isFinite(max) && max >= safeMin ? max : MAX_ZOOM_FACTOR;
  const clamped = Math.min(safeMax, Math.max(safeMin, value));
  return Math.round(clamped * 100) / 100;
}

export function resolveNativeZoom(
  zoomFactor: number,
  bounds: NativeZoomBounds = {},
): number {
  const requested = clampZoomFactor(zoomFactor);
  const hwMin =
    typeof bounds.minZoom === "number" &&
    Number.isFinite(bounds.minZoom) &&
    bounds.minZoom > 0
      ? bounds.minZoom
      : MIN_ZOOM_FACTOR;
  const hwMax =
    typeof bounds.maxZoom === "number" &&
    Number.isFinite(bounds.maxZoom) &&
    bounds.maxZoom >= hwMin
      ? bounds.maxZoom
      : MAX_ZOOM_FACTOR;
  const baseZoom = Math.max(MIN_ZOOM_FACTOR, hwMin);
  const scaled = baseZoom * requested;
  return Math.min(hwMax, Math.max(hwMin, Math.round(scaled * 100) / 100));
}

export function resolveExpoNormalizedZoom(
  zoomFactor: number,
  maxFactor: number = MAX_ZOOM_FACTOR,
): number {
  const clamped = clampZoomFactor(zoomFactor, MIN_ZOOM_FACTOR, maxFactor);
  const span = Math.max(1, maxFactor - MIN_ZOOM_FACTOR);
  return Math.min(
    1,
    Math.max(0, Math.round(((clamped - MIN_ZOOM_FACTOR) / span) * 1000) / 1000),
  );
}

export function clampExposureBias(
  value: number,
  min: number = MIN_EXPOSURE_BIAS,
  max: number = MAX_EXPOSURE_BIAS,
): number {
  if (!Number.isFinite(value)) return 0;
  const safeMin = Number.isFinite(min) ? min : MIN_EXPOSURE_BIAS;
  const safeMax =
    Number.isFinite(max) && max >= safeMin ? max : MAX_EXPOSURE_BIAS;
  const clamped = Math.min(safeMax, Math.max(safeMin, value));
  const rounded = Math.round(clamped * 10) / 10;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function resolveNativeExposureBias(
  exposureBias: number,
  bounds: NativeExposureBounds = {},
): number | null {
  if (bounds.supportsExposureBias === false) return null;
  const hwMin =
    typeof bounds.minExposureBias === "number" &&
    Number.isFinite(bounds.minExposureBias)
      ? bounds.minExposureBias
      : MIN_EXPOSURE_BIAS;
  const hwMax =
    typeof bounds.maxExposureBias === "number" &&
    Number.isFinite(bounds.maxExposureBias) &&
    bounds.maxExposureBias >= hwMin
      ? bounds.maxExposureBias
      : MAX_EXPOSURE_BIAS;
  return clampExposureBias(exposureBias, hwMin, hwMax);
}

export function formatZoomLabel(zoom: number): string {
  const safe = clampZoomFactor(zoom);
  return Number.isInteger(safe) ? `${safe}.0x` : `${safe.toFixed(1)}x`;
}

export function formatExposureLabel(ev: number): string {
  const safe = clampExposureBias(ev);
  const prefix = safe > 0 ? "+" : "";
  return `${prefix}${safe.toFixed(1)}`;
}

export interface BrightnessPresetOption {
  readonly value: number;
  readonly label: string;
}

export const BRIGHTNESS_PRESET_OPTIONS: readonly BrightnessPresetOption[] = [
  { value: -1.5, label: "OSCURO" },
  { value: 0, label: "NORMAL" },
  { value: 1.5, label: "CLARO" },
];

export function formatBrightnessLabel(ev: number): string {
  const safe = clampExposureBias(ev);
  if (safe <= -0.3) return "TINIEBLAS";
  if (safe >= 0.3) return "CLARIDAD";
  return "PENUMBRA";
}
