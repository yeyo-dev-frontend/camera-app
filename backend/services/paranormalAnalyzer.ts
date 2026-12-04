import { FILTER_LORE_PROFILES } from "../constants/remotePresets.ts";
import type {
  CaptureAnalysisInput,
  CaptureAnalysisReport,
  FilterLoreProfile,
} from "../types/domain.ts";
import { FrequencyService, frequencyService } from "./frequencyService.ts";
import {
  computeSpectralMetrics,
  normalizeCaptureInput,
} from "./paranormalMetrics.ts";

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

  public analyzeCapture(
    payload: CaptureAnalysisInput = {},
    now: Date = new Date(),
  ): CaptureAnalysisReport {
    const input = normalizeCaptureInput(payload);
    const profile = Object.hasOwn(this.loreProfiles, input.filterId)
      ? this.loreProfiles[input.filterId]
      : this.loreProfiles.abismo;
    const phase = this.frequencyService.resolveParanormalPhase(now);
    const metrics = computeSpectralMetrics(input, profile, phase);

    const caseCode = metrics.digest.slice(0, 4).toUpperCase();
    const cleanTag = input.filterId.slice(0, 6).toUpperCase();

    return {
      caseId: `EXP-${caseCode}-${cleanTag}`,
      filterId: input.filterId,
      filterName: input.filterName,
      intensity: Math.round(input.intensity * 100),
      threatLevel: metrics.threatLevel,
      emfReading: `${metrics.emfValue.toFixed(1)} mG`,
      emfNumeric: metrics.emfValue,
      frequencyHz: `${metrics.freqValue.toFixed(1)} Hz`,
      temperatureDrop: `${metrics.tempDrop.toFixed(1)} °C`,
      anomalyType: profile.anomalies[metrics.anomalyIndex],
      verdict: profile.verdicts[metrics.verdictIndex],
      phaseLabel: phase.label,
      checksum: metrics.digest.slice(0, 12).toUpperCase(),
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
