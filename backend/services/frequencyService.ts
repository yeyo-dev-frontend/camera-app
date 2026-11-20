import { REMOTE_DARK_PRESETS } from "../constants/remotePresets.ts";
import type {
  ParanormalPhase,
  RemoteFilterPreset,
  RemoteFrequenciesResponse,
} from "../types/domain.ts";

export class FrequencyService {
  private readonly presets: readonly RemoteFilterPreset[];

  public constructor(
    presets: readonly RemoteFilterPreset[] = REMOTE_DARK_PRESETS,
  ) {
    this.presets = presets;
  }

  public resolveParanormalPhase(date: Date = new Date()): ParanormalPhase {
    const hour = date.getHours();
    if (hour >= 0 && hour < 4) {
      return {
        code: "WITCHING_HOUR",
        label: "HORA BRUJA · ACTIVIDAD MÁXIMA",
        baseEmfFloor: 4.8,
        intensityMultiplier: 1.15,
      };
    }
    if (hour >= 20 || hour < 6) {
      return {
        code: "NOCTURNAL_THRESHOLD",
        label: "UMBRAL NOCTURNO · SEÑAL ALTA",
        baseEmfFloor: 3.4,
        intensityMultiplier: 1.08,
      };
    }
    if (hour >= 17 && hour < 20) {
      return {
        code: "TWILIGHT_DRIFT",
        label: "CREPÚSCULO · INTERFERENCIA MEDIA",
        baseEmfFloor: 2.5,
        intensityMultiplier: 1.0,
      };
    }
    return {
      code: "DIURNAL_ECHO",
      label: "VIGILIA DIURNA · ECO RESIDUAL",
      baseEmfFloor: 1.6,
      intensityMultiplier: 0.95,
    };
  }

  private calibratePresetForPhase(
    preset: RemoteFilterPreset,
    phase: ParanormalPhase,
  ): RemoteFilterPreset {
    const mult = phase.intensityMultiplier || 1;
    const calibratedGrain = Math.min(
      0.35,
      Number((preset.grainOpacity * mult).toFixed(3)),
    );
    const calibratedShift = Math.round(preset.chromaticShift * mult);
    return {
      ...preset,
      grainOpacity: calibratedGrain,
      chromaticShift: calibratedShift,
    };
  }

  public getRemoteFrequencies(
    now: Date = new Date(),
    collection: string = "all",
  ): RemoteFrequenciesResponse {
    const phase = this.resolveParanormalPhase(now);
    const normalizedCollection = (collection || "all").toLowerCase();

    let selected: readonly RemoteFilterPreset[] = this.presets;
    if (normalizedCollection === "clasica") {
      selected = [];
    } else if (
      normalizedCollection === "espectral" ||
      normalizedCollection === "ocultista"
    ) {
      selected = this.presets.filter(
        (preset) => preset.collection === normalizedCollection,
      );
    }

    return {
      status: "online",
      serverTime: now.toISOString(),
      collection: normalizedCollection,
      phase,
      presets: selected.map((preset) =>
        this.calibratePresetForPhase(preset, phase),
      ),
    };
  }
}

export const frequencyService = new FrequencyService();

export function resolveParanormalPhase(
  date: Date = new Date(),
): ParanormalPhase {
  return frequencyService.resolveParanormalPhase(date);
}

export function getRemoteFrequencies(
  now: Date = new Date(),
  collection: string = "all",
): RemoteFrequenciesResponse {
  return frequencyService.getRemoteFrequencies(now, collection);
}
