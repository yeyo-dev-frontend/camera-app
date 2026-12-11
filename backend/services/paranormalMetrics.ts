import crypto from "node:crypto";

import type {
  CaptureAnalysisInput,
  FilterLoreProfile,
  ParanormalPhase,
  ThreatLevel,
} from "../types/domain.ts";

export interface NormalizedCaptureInput {
  readonly filterId: string;
  readonly filterName: string;
  readonly intensity: number;
  readonly showParanormalOverlay: boolean;
  readonly fileSize: number;
  readonly byteSignature: string;
  readonly entityId: string;
  readonly entitySide: string;
  readonly shotFraming: string;
  readonly faceEffect: string;
}

export interface ComputedSpectralMetrics {
  readonly digest: string;
  readonly emfValue: number;
  readonly freqValue: number;
  readonly tempDrop: number;
  readonly threatLevel: ThreatLevel;
  readonly anomalySeed: number;
  readonly verdictSeed: number;
  readonly whisperSeed: number;
}

function clampNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  // Accept numeric inputs and numeric strings, never invoke user object coercion.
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

export function resolveThreatLevel(emfValue: number): ThreatLevel {
  if (emfValue >= 8.2) return "CRÍTICO";
  if (emfValue >= 5.8) return "ALTO";
  if (emfValue >= 3.5) return "MODERADO";
  return "LATENTE";
}

export function normalizeCaptureInput(
  payload: CaptureAnalysisInput = {},
): NormalizedCaptureInput {
  const safe: CaptureAnalysisInput =
    payload && typeof payload === "object" && !Array.isArray(payload)
      ? payload
      : {};
  const filterId = cleanToken(safe.filterId, "abismo");
  const filterName =
    typeof safe.filterName === "string" && safe.filterName.trim()
      ? safe.filterName.trim().toUpperCase()
      : filterId.toUpperCase();
  const byteSignature =
    typeof safe.byteSignature === "string" && safe.byteSignature.trim()
      ? safe.byteSignature.trim()
      : "00ff8a3c";

  return {
    filterId,
    filterName,
    intensity: clampNumber(safe.intensity, 0, 1, 1),
    showParanormalOverlay: Boolean(safe.showParanormalOverlay ?? true),
    fileSize: clampNumber(safe.fileSize, 0, 100_000_000, 0),
    byteSignature,
    entityId: cleanToken(safe.entityId),
    entitySide: cleanToken(safe.entitySide, "background"),
    shotFraming: cleanToken(safe.shotFraming),
    faceEffect: cleanToken(safe.faceEffect),
  };
}

export function computeSpectralMetrics(
  input: NormalizedCaptureInput,
  profile: FilterLoreProfile,
  phase: ParanormalPhase,
  extraEntityBonus: number = 0,
): ComputedSpectralMetrics {
  const seedInput = [
    input.filterId,
    input.intensity.toFixed(2),
    String(input.showParanormalOverlay),
    String(input.fileSize),
    input.byteSignature,
    input.entityId,
    input.entitySide,
    input.faceEffect,
  ].join(":");
  const digest = crypto.createHash("sha256").update(seedInput).digest("hex");

  const n1 = parseInt(digest.slice(0, 4), 16) / 65535;
  const n2 = parseInt(digest.slice(4, 8), 16) / 65535;
  const n3 = parseInt(digest.slice(8, 12), 16) / 65535;

  const overlayBoost = input.showParanormalOverlay ? 1.3 : 0;
  const rawEmf =
    phase.baseEmfFloor +
    profile.resonanceBonus * (0.45 + input.intensity * 0.55) +
    overlayBoost +
    extraEntityBonus +
    n1 * 2.6;

  const emfValue = Math.min(12.9, Math.max(0.8, Number(rawEmf.toFixed(1))));
  const freqValue = Number(
    (14.2 + n2 * 11.4 + input.intensity * 3.1).toFixed(1),
  );
  const tempDrop = Number((-1.2 - n3 * 5.8 - input.intensity * 1.9).toFixed(1));

  return {
    digest,
    emfValue,
    freqValue,
    tempDrop,
    threatLevel: resolveThreatLevel(emfValue),
    anomalySeed: parseInt(digest.slice(12, 14), 16),
    verdictSeed: parseInt(digest.slice(14, 16), 16),
    whisperSeed: parseInt(digest.slice(16, 18), 16),
  };
}
