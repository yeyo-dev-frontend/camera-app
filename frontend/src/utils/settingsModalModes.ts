import type { FlashMode, SegmentedOption } from "../types/camera";

export type LightingMode = "off" | "auto" | "flash" | "torch";
export type HudDisplayMode = "full" | "filters" | "clean";

export const LIGHTING_OPTIONS: readonly SegmentedOption<LightingMode>[] = [
  { key: "off", label: "OSCURIDAD" },
  { key: "auto", label: "INSTINTO" },
  { key: "flash", label: "RELÁMPAGO" },
  { key: "torch", label: "ANTORCHA" },
];

export const HUD_DISPLAY_OPTIONS: readonly SegmentedOption<HudDisplayMode>[] = [
  { key: "full", label: "COMPLETO" },
  { key: "filters", label: "SOLO FILTROS" },
  { key: "clean", label: "LIMPIO" },
];

export function resolveLightingMode(
  flash: FlashMode,
  enableTorch: boolean,
): LightingMode {
  if (enableTorch) return "torch";
  if (flash === "on") return "flash";
  if (flash === "auto") return "auto";
  return "off";
}

export function mapLightingModeToSettings(mode: LightingMode): {
  readonly flash: FlashMode;
  readonly enableTorch: boolean;
} {
  return {
    flash: mode === "flash" ? "on" : mode === "auto" ? "auto" : "off",
    enableTorch: mode === "torch",
  };
}

export function resolveHudDisplayMode(
  showFilterBar: boolean,
  showParanormalOverlay: boolean,
  showGuides: boolean,
): HudDisplayMode {
  if (showFilterBar && (showParanormalOverlay || showGuides)) return "full";
  if (showFilterBar) return "filters";
  return "clean";
}

export function mapHudDisplayModeToSettings(mode: HudDisplayMode): {
  readonly showFilterBar: boolean;
  readonly showParanormalOverlay: boolean;
  readonly showGuides: boolean;
} {
  const showExtras = mode === "full";
  return {
    showFilterBar: mode !== "clean",
    showParanormalOverlay: showExtras,
    showGuides: showExtras,
  };
}
