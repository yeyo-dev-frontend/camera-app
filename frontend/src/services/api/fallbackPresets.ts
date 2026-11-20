import type { FilterPreset } from "../../types/filters";

export const FALLBACK_DYNAMIC_PRESETS: FilterPreset[] = [
  {
    id: "ectoplasma",
    name: "ECTOPLASMA",
    subtitle: "Niebla cian espectral",
    collection: "espectral",
    accentColor: "#38bdf8",
    dotColor: "#06b6d4",
    colorMatrix: [
      0.24, 0.34, 0.18, 0, 0.02, 0.28, 0.94, 0.38, 0, 0.03, 0.34, 0.58, 1.06, 0,
      0.04, 0, 0, 0, 1, 0,
    ],
    edgeColors: [
      "rgba(6, 55, 72, 0.34)",
      "rgba(12, 110, 130, 0.05)",
      "rgba(6, 55, 72, 0.34)",
    ],
    vignetteColor: "rgba(2, 18, 26, 0.44)",
    scanlines: true,
    chromaticShift: 10,
    grainOpacity: 0.14,
    remote: true,
  },
  {
    id: "ceniza",
    name: "CENIZA",
    subtitle: "Niebla pálida silenciosa",
    collection: "espectral",
    accentColor: "#94a3b8",
    dotColor: "#cbd5e1",
    colorMatrix: [
      0.52, 0.54, 0.28, 0, 0.03, 0.48, 0.56, 0.3, 0, 0.03, 0.46, 0.54, 0.4, 0,
      0.04, 0, 0, 0, 1, 0,
    ],
    edgeColors: [
      "rgba(28, 34, 42, 0.36)",
      "rgba(90, 100, 115, 0.05)",
      "rgba(28, 34, 42, 0.36)",
    ],
    vignetteColor: "rgba(10, 12, 16, 0.44)",
    scanlines: false,
    chromaticShift: 4,
    grainOpacity: 0.16,
    remote: true,
  },
  {
    id: "ritual",
    name: "RITUAL",
    subtitle: "Ámbar de catacumba",
    collection: "ocultista",
    accentColor: "#f59e0b",
    dotColor: "#d97706",
    colorMatrix: [
      1.02, 0.46, 0.14, 0, 0.03, 0.34, 0.72, 0.14, 0, 0.02, 0.14, 0.24, 0.18, 0,
      0.01, 0, 0, 0, 1, 0,
    ],
    edgeColors: [
      "rgba(92, 32, 4, 0.36)",
      "rgba(60, 18, 0, 0.06)",
      "rgba(92, 32, 4, 0.36)",
    ],
    vignetteColor: "rgba(24, 8, 0, 0.46)",
    scanlines: false,
    chromaticShift: 6,
    grainOpacity: 0.13,
    remote: true,
  },
  {
    id: "eclipse",
    name: "ECLIPSE",
    subtitle: "Púrpura abismal profundo",
    collection: "ocultista",
    accentColor: "#e879f9",
    dotColor: "#d946ef",
    colorMatrix: [
      0.78, 0.28, 0.42, 0, 0.03, 0.22, 0.36, 0.28, 0, 0.01, 0.42, 0.34, 0.94, 0,
      0.03, 0, 0, 0, 1, 0,
    ],
    edgeColors: [
      "rgba(72, 6, 68, 0.36)",
      "rgba(32, 0, 48, 0.06)",
      "rgba(72, 6, 68, 0.36)",
    ],
    vignetteColor: "rgba(16, 0, 22, 0.46)",
    scanlines: true,
    chromaticShift: 12,
    grainOpacity: 0.15,
    remote: true,
  },
];

export function filterFallbackByCollection(
  collection: string = "all",
): FilterPreset[] {
  const norm = (collection || "all").toLowerCase();
  if (norm === "clasica") return [];
  if (norm === "espectral" || norm === "ocultista") {
    return FALLBACK_DYNAMIC_PRESETS.filter((p) => p.collection === norm);
  }
  return FALLBACK_DYNAMIC_PRESETS;
}
