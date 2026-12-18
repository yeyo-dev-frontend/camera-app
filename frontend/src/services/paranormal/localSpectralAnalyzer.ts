// On-device port of the backend's spectral analyzer (backend/services/
// paranormalAnalyzer.ts + paranormalMetrics.ts + frequencyService.ts), so the
// release build gives the same reports, lore and phases with no server.
import {
  ENTITY_LORE_PROFILES,
  FACE_CURSE_WHISPERS,
  formatEntityLoreText,
} from "../../constants/paranormalLore/entityLoreProfiles.ts";
import { FILTER_LORE_PROFILES } from "../../constants/paranormalLore/filterLoreProfiles.ts";
import type { FilterLoreProfile } from "../../constants/paranormalLore/types";
import type { FilterPreset } from "../../types/filters";
import type {
  ParanormalPhase,
  ParanormalReport,
  ThreatLevel,
} from "../../types/paranormal";

export interface LocalCaptureInput {
  readonly filterId?: string;
  readonly filterName?: string;
  readonly intensity?: number;
  readonly showParanormalOverlay?: boolean;
  readonly fileSize?: number;
  readonly byteSignature?: string;
  readonly entityId?: string | null;
  readonly entitySide?: string | null;
  readonly shotFraming?: string | null;
  readonly faceEffect?: string;
}

export function resolveParanormalPhase(
  date: Date = new Date(),
): ParanormalPhase {
  const hour = date.getHours();
  if (hour >= 0 && hour < 4) {
    return {
      code: "WITCHING_HOUR",
      label: "03:00 · HORA MALDITA",
      baseEmfFloor: 4.8,
      intensityMultiplier: 1.15,
    };
  }
  if (hour >= 20 || hour < 6) {
    return {
      code: "NOCTURNAL_THRESHOLD",
      label: "ACECHO NOCTURNO · SEÑAL ALTA",
      baseEmfFloor: 3.4,
      intensityMultiplier: 1.08,
    };
  }
  if (hour >= 17 && hour < 20) {
    return {
      code: "TWILIGHT_DRIFT",
      label: "PENUMBRA · SUSURROS ACTIVOS",
      baseEmfFloor: 2.5,
      intensityMultiplier: 1.0,
    };
  }
  return {
    code: "DIURNAL_ECHO",
    label: "SOMBRA A PLENA LUZ · ECO OCULTO",
    baseEmfFloor: 1.6,
    intensityMultiplier: 0.95,
  };
}

export function calibratePresetForPhase(
  preset: FilterPreset,
  phase: ParanormalPhase,
): FilterPreset {
  const mult = phase.intensityMultiplier || 1;
  return {
    ...preset,
    grainOpacity: Math.min(
      0.35,
      Number(((preset.grainOpacity ?? 0) * mult).toFixed(3)),
    ),
    chromaticShift: Math.round((preset.chromaticShift ?? 0) * mult),
  };
}

export function resolveThreatLevel(emfValue: number): ThreatLevel {
  if (emfValue >= 8.2) return "CRÍTICO";
  if (emfValue >= 5.8) return "ALTO";
  if (emfValue >= 3.5) return "MODERADO";
  return "LATENTE";
}

// Deterministic 64-hex digest (8 FNV-1a lanes). The backend uses sha256; only
// stable pseudo-randomness is needed here, without a crypto dependency.
export function spectralDigest(text: string): string {
  let out = "";
  for (let lane = 0; lane < 8; lane++) {
    let h = (2166136261 ^ Math.imul(lane + 1, 0x9e3779b1)) >>> 0;
    for (let i = 0; i < text.length; i++) {
      h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
    }
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
    out += ((h ^ (h >>> 16)) >>> 0).toString(16).padStart(8, "0");
  }
  return out;
}

function clampNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  if (typeof value !== "number" && typeof value !== "string") return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function cleanToken(value: unknown, fallback: string = ""): string {
  return typeof value === "string" && value.trim()
    ? value.trim().toLowerCase()
    : fallback;
}

function ownEntry<T>(table: Readonly<Record<string, T>>, key: string) {
  return key && Object.hasOwn(table, key) ? table[key] : null;
}

export function analyzeCaptureLocally(
  payload: LocalCaptureInput = {},
  now: Date = new Date(),
): ParanormalReport {
  const filterId = cleanToken(payload.filterId, "abismo");
  const filterName =
    typeof payload.filterName === "string" && payload.filterName.trim()
      ? payload.filterName.trim().toUpperCase()
      : filterId.toUpperCase();
  const intensity = clampNumber(payload.intensity, 0, 1, 1);
  const showOverlay = Boolean(payload.showParanormalOverlay ?? true);
  const fileSize = clampNumber(payload.fileSize, 0, 100_000_000, 0);
  const byteSignature =
    typeof payload.byteSignature === "string" && payload.byteSignature.trim()
      ? payload.byteSignature.trim()
      : "00ff8a3c";
  const entityId = cleanToken(payload.entityId);
  const entitySide = cleanToken(payload.entitySide, "background");
  const faceEffect = cleanToken(payload.faceEffect);

  const filterProfile: FilterLoreProfile =
    ownEntry(FILTER_LORE_PROFILES, filterId) ?? FILTER_LORE_PROFILES.abismo;
  const entityProfile = ownEntry(ENTITY_LORE_PROFILES, entityId);
  const phase = resolveParanormalPhase(now);

  const digest = spectralDigest(
    [
      filterId,
      intensity.toFixed(2),
      String(showOverlay),
      String(fileSize),
      byteSignature,
      entityId,
      entitySide,
      faceEffect,
    ].join(":"),
  );
  const n1 = parseInt(digest.slice(0, 4), 16) / 65535;
  const n2 = parseInt(digest.slice(4, 8), 16) / 65535;
  const n3 = parseInt(digest.slice(8, 12), 16) / 65535;
  const rawEmf =
    phase.baseEmfFloor +
    filterProfile.resonanceBonus * (0.45 + intensity * 0.55) +
    (showOverlay ? 1.3 : 0) +
    (entityProfile?.resonanceBonus ?? 0) +
    n1 * 2.6;
  const emfValue = Math.min(12.9, Math.max(0.8, Number(rawEmf.toFixed(1))));
  const freqValue = Number((14.2 + n2 * 11.4 + intensity * 3.1).toFixed(1));
  const tempDrop = Number((-1.2 - n3 * 5.8 - intensity * 1.9).toFixed(1));
  const anomalySeed = parseInt(digest.slice(12, 14), 16);
  const verdictSeed = parseInt(digest.slice(14, 16), 16);
  const whisperSeed = parseInt(digest.slice(16, 18), 16);

  const lore = entityProfile ?? filterProfile;
  const anomalyType = formatEntityLoreText(
    lore.anomalies[anomalySeed % lore.anomalies.length],
    entitySide,
  );
  const baseVerdict = formatEntityLoreText(
    lore.verdicts[verdictSeed % lore.verdicts.length],
    entitySide,
  );
  const verdict =
    entityProfile && filterId === "original"
      ? `A lente limpio y sin alteraciones… ${baseVerdict.charAt(0).toLowerCase()}${baseVerdict.slice(1)}`
      : baseVerdict;
  const whisperPool = ownEntry(FACE_CURSE_WHISPERS, faceEffect) ??
    lore.whispers ?? ["«No mires detrás de ti… ya salió de la foto.»"];
  const whisper = formatEntityLoreText(
    whisperPool[whisperSeed % whisperPool.length],
    entitySide,
  );

  return {
    caseId: `EXP-${digest.slice(0, 4).toUpperCase()}-${digest.slice(4, 8).toUpperCase()}`,
    filterId,
    filterName,
    intensity: Math.round(intensity * 100),
    threatLevel: resolveThreatLevel(emfValue),
    emfReading: `${emfValue.toFixed(1)} mG`,
    emfNumeric: emfValue,
    frequencyHz: `${freqValue.toFixed(1)} Hz`,
    temperatureDrop: `${tempDrop.toFixed(1)} °C`,
    anomalyType,
    verdict,
    whisper,
    phaseLabel: phase.label,
    checksum: digest.slice(0, 12).toUpperCase(),
    analyzedAt: now.toISOString(),
    source: "LOCAL_SPECTRAL_CORE",
  };
}
