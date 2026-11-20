import type { FilterPreset } from "../types/filters";
import { DARK_PRESETS } from "./filterPresets.ts";

export const CAMERA_FILTERS: FilterPreset[] = DARK_PRESETS;
export const DEFAULT_FILTER_ID = "abismo";

const FILTERS_BY_ID = new Map<string, FilterPreset>(
  CAMERA_FILTERS.map((filter) => [filter.id, filter]),
);
const DEFAULT_FILTER: FilterPreset =
  FILTERS_BY_ID.get(DEFAULT_FILTER_ID) ?? CAMERA_FILTERS[0];

let combinedFilters: FilterPreset[] = [...CAMERA_FILTERS];

export function isValidFilterPreset(preset: unknown): preset is FilterPreset {
  if (!preset || typeof preset !== "object") return false;
  const candidate = preset as Record<string, unknown>;
  return Boolean(
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    Array.isArray(candidate.colorMatrix) &&
    candidate.colorMatrix.length === 20 &&
    Array.isArray(candidate.edgeColors) &&
    candidate.edgeColors.length === 3 &&
    typeof candidate.vignetteColor === "string",
  );
}

export function registerRemoteFilters(
  remotePresets: unknown[] = [],
): FilterPreset[] {
  if (!Array.isArray(remotePresets)) return combinedFilters;
  const validRemote = remotePresets.filter(isValidFilterPreset);
  const nextMap = new Map<string, FilterPreset>(
    CAMERA_FILTERS.map((f) => [f.id, f]),
  );
  for (const preset of validRemote) {
    if (!nextMap.has(preset.id)) {
      nextMap.set(preset.id, preset);
    }
  }
  FILTERS_BY_ID.clear();
  for (const [id, preset] of nextMap.entries()) {
    FILTERS_BY_ID.set(id, preset);
  }
  combinedFilters = Array.from(nextMap.values());
  return combinedFilters;
}

export function getAvailableFilters(): FilterPreset[] {
  return combinedFilters;
}

export function getFilterById(filterId?: string | null): FilterPreset {
  if (!filterId) return DEFAULT_FILTER;
  return FILTERS_BY_ID.get(filterId) || DEFAULT_FILTER;
}
