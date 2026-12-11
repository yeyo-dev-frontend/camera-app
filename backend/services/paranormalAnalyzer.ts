import {
  ENTITY_LORE_PROFILES,
  FACE_CURSE_WHISPERS,
  formatEntityLoreText,
} from "../constants/entityLoreProfiles.ts";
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
    const filterProfile = Object.hasOwn(this.loreProfiles, input.filterId)
      ? this.loreProfiles[input.filterId]
      : this.loreProfiles.abismo;
    const entityProfile =
      input.entityId && Object.hasOwn(ENTITY_LORE_PROFILES, input.entityId)
        ? ENTITY_LORE_PROFILES[input.entityId]
        : null;

    const phase = this.frequencyService.resolveParanormalPhase(now);
    const metrics = computeSpectralMetrics(
      input,
      filterProfile,
      phase,
      entityProfile?.resonanceBonus ?? 0,
    );

    const anomalyType = entityProfile
      ? formatEntityLoreText(
          entityProfile.anomalies[
            metrics.anomalySeed % entityProfile.anomalies.length
          ],
          input.entitySide,
        )
      : filterProfile.anomalies[
          metrics.anomalySeed % filterProfile.anomalies.length
        ];

    const baseVerdict = entityProfile
      ? formatEntityLoreText(
          entityProfile.verdicts[
            metrics.verdictSeed % entityProfile.verdicts.length
          ],
          input.entitySide,
        )
      : filterProfile.verdicts[
          metrics.verdictSeed % filterProfile.verdicts.length
        ];

    const verdict =
      entityProfile && input.filterId === "original"
        ? `A lente limpio y sin alteraciones… ${baseVerdict.charAt(0).toLowerCase()}${baseVerdict.slice(1)}`
        : baseVerdict;

    const faceWhispers =
      input.faceEffect && Object.hasOwn(FACE_CURSE_WHISPERS, input.faceEffect)
        ? FACE_CURSE_WHISPERS[input.faceEffect]
        : null;
    const whisperPool = faceWhispers ??
      entityProfile?.whispers ??
      filterProfile.whispers ?? [
        "«No mires detrás de ti… ya salió de la foto.»",
      ];
    const rawWhisper = whisperPool[metrics.whisperSeed % whisperPool.length];
    const whisper = formatEntityLoreText(rawWhisper, input.entitySide);

    const caseCode = metrics.digest.slice(0, 4).toUpperCase();
    const sectorCode = metrics.digest.slice(4, 8).toUpperCase();

    return {
      caseId: `EXP-${caseCode}-${sectorCode}`,
      filterId: input.filterId,
      filterName: input.filterName,
      intensity: Math.round(input.intensity * 100),
      threatLevel: metrics.threatLevel,
      emfReading: `${metrics.emfValue.toFixed(1)} mG`,
      emfNumeric: metrics.emfValue,
      frequencyHz: `${metrics.freqValue.toFixed(1)} Hz`,
      temperatureDrop: `${metrics.tempDrop.toFixed(1)} °C`,
      anomalyType,
      verdict,
      whisper,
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
