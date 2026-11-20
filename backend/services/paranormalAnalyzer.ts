import crypto from "node:crypto";

import { FILTER_LORE_PROFILES } from "../constants/remotePresets.ts";
import type {
  CaptureAnalysisInput,
  CaptureAnalysisReport,
  FilterLoreProfile,
  ThreatLevel,
} from "../types/domain.ts";
import { FrequencyService, frequencyService } from "./frequencyService.ts";

export class ParanormalAnalyzerService {
  private readonly frequencyService: FrequencyService;
  private readonly loreProfiles: Readonly<Record<string, FilterLoreProfile>>;

  public constructor(
    freqService: FrequencyService = frequencyService,
    loreProfiles: Readonly<
      Record<string, FilterLoreProfile>
    > = FILTER_LORE_PROFILES,
  ) {
    this.frequencyService = freqService;
    this.loreProfiles = loreProfiles;
  }

  private clampNumber(
    value: unknown,
    min: number,
    max: number,
    fallback: number,
  ): number {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  }

  private resolveThreatLevel(emfValue: number): ThreatLevel {
    if (emfValue >= 8.2) return "CRÍTICO";
    if (emfValue >= 5.8) return "ALTO";
    if (emfValue >= 3.5) return "MODERADO";
    return "LATENTE";
  }

  public analyzeCapture(
    payload: CaptureAnalysisInput = {},
    now: Date = new Date(),
  ): CaptureAnalysisReport {
    const filterId =
      typeof payload.filterId === "string" && payload.filterId.trim()
        ? payload.filterId.trim().toLowerCase()
        : "abismo";
    const filterName =
      typeof payload.filterName === "string" && payload.filterName.trim()
        ? payload.filterName.trim().toUpperCase()
        : filterId.toUpperCase();
    const intensity = this.clampNumber(payload.intensity, 0, 1, 1);
    const showParanormalOverlay = Boolean(
      payload.showParanormalOverlay ?? true,
    );
    const fileSize = this.clampNumber(payload.fileSize, 0, 100_000_000, 0);
    const byteSignature =
      typeof payload.byteSignature === "string" && payload.byteSignature.trim()
        ? payload.byteSignature.trim()
        : "00ff8a3c";

    const seedInput = `${filterId}:${intensity.toFixed(2)}:${showParanormalOverlay}:${fileSize}:${byteSignature}`;
    const digest = crypto.createHash("sha256").update(seedInput).digest("hex");

    const n1 = parseInt(digest.slice(0, 4), 16) / 65535;
    const n2 = parseInt(digest.slice(4, 8), 16) / 65535;
    const n3 = parseInt(digest.slice(8, 12), 16) / 65535;

    const profile = this.loreProfiles[filterId] || this.loreProfiles.abismo;
    const phase = this.frequencyService.resolveParanormalPhase(now);
    const overlayBoost =
      showParanormalOverlay && filterId !== "original" ? 1.4 : 0;

    const rawEmf =
      phase.baseEmfFloor +
      profile.resonanceBonus * (0.45 + intensity * 0.55) +
      overlayBoost +
      n1 * 2.6;
    const emfValue = Math.min(12.9, Math.max(0.8, Number(rawEmf.toFixed(1))));

    const freqValue = Number((14.2 + n2 * 11.4 + intensity * 3.1).toFixed(1));
    const tempDrop = Number((-1.2 - n3 * 5.8 - intensity * 1.9).toFixed(1));
    const threatLevel = this.resolveThreatLevel(emfValue);

    const anomalyIndex =
      parseInt(digest.slice(12, 14), 16) % profile.anomalies.length;
    const verdictIndex =
      parseInt(digest.slice(14, 16), 16) % profile.verdicts.length;

    const caseCode = digest.slice(0, 4).toUpperCase();
    const cleanTag = filterId.slice(0, 6).toUpperCase();

    return {
      caseId: `EXP-${caseCode}-${cleanTag}`,
      filterId,
      filterName,
      intensity: Math.round(intensity * 100),
      threatLevel,
      emfReading: `${emfValue.toFixed(1)} mG`,
      emfNumeric: emfValue,
      frequencyHz: `${freqValue.toFixed(1)} Hz`,
      temperatureDrop: `${tempDrop.toFixed(1)} °C`,
      anomalyType: profile.anomalies[anomalyIndex],
      verdict: profile.verdicts[verdictIndex],
      phaseLabel: phase.label,
      checksum: digest.slice(0, 12).toUpperCase(),
      analyzedAt: now.toISOString(),
      source: "HONO_SPECTRAL_CORE",
    };
  }
}

export const paranormalAnalyzerService = new ParanormalAnalyzerService();

export function analyzeCapturePayload(
  payload: CaptureAnalysisInput = {},
  now: Date = new Date(),
): CaptureAnalysisReport {
  return paranormalAnalyzerService.analyzeCapture(payload, now);
}
