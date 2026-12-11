export type FlashMode = "off" | "on" | "auto";
export type TimerSeconds = 0 | 3 | 5;
export type PhotoQuality = "standard" | "high" | "max";
export type FilterCollection = "all" | "espectral" | "ocultista" | "clasica";
export type ThreatLevel = "CRÍTICO" | "ALTO" | "MODERADO" | "LATENTE";

export type ParanormalPhaseCode =
  "WITCHING_HOUR" | "NOCTURNAL_THRESHOLD" | "TWILIGHT_DRIFT" | "DIURNAL_ECHO";

export type EdgeColorTriplet = readonly [string, string, string];

export interface RemoteFilterPreset {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly collection: Exclude<FilterCollection, "all" | "clasica">;
  readonly accentColor: string;
  readonly dotColor: string;
  readonly colorMatrix: readonly number[];
  readonly edgeColors: EdgeColorTriplet;
  readonly vignetteColor: string;
  readonly scanlines: boolean;
  readonly chromaticShift: number;
  readonly grainOpacity: number;
  readonly remote: boolean;
}

export interface FilterLoreProfile {
  readonly resonanceBonus: number;
  readonly anomalies: readonly string[];
  readonly verdicts: readonly string[];
  readonly whispers: readonly string[];
}

export interface ParanormalPhase {
  readonly code: ParanormalPhaseCode;
  readonly label: string;
  readonly baseEmfFloor: number;
  readonly intensityMultiplier: number;
}

export interface RemoteFrequenciesResponse {
  readonly status: "online";
  readonly serverTime: string;
  readonly collection: string;
  readonly phase: ParanormalPhase;
  readonly presets: RemoteFilterPreset[];
}

export interface CameraSettings {
  flash: FlashMode;
  enableTorch: boolean;
  timerSeconds: TimerSeconds;
  photoQuality: PhotoQuality;
  zoom: number;
  exposureBias: number;
  showFilterBar: boolean;
  showParanormalOverlay: boolean;
  showGuides: boolean;
  mirrorFront: boolean;
  activeProfileId: string;
}

export interface SceneProfileSettings {
  readonly flash: FlashMode;
  readonly enableTorch: boolean;
  readonly photoQuality: PhotoQuality;
  readonly zoom?: number;
  readonly exposureBias?: number;
  readonly showFilterBar: boolean;
  readonly showParanormalOverlay: boolean;
  readonly showGuides: boolean;
  readonly recommendedFilterId: string;
  readonly recommendedIntensity: number;
}

export interface CameraSceneProfile {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly settings: SceneProfileSettings;
}

export interface CameraSettingsPayload {
  readonly settings: CameraSettings;
  readonly profiles: readonly CameraSceneProfile[];
  readonly updatedAt: string;
}

export interface CaptureAnalysisInput {
  readonly filterId?: unknown;
  readonly filterName?: unknown;
  readonly intensity?: unknown;
  readonly showParanormalOverlay?: unknown;
  readonly fileSize?: unknown;
  readonly byteSignature?: unknown;
  readonly entityId?: unknown;
  readonly entitySide?: unknown;
  readonly shotFraming?: unknown;
  readonly faceEffect?: unknown;
}

export interface CaptureAnalysisReport {
  readonly caseId: string;
  readonly filterId: string;
  readonly filterName: string;
  readonly intensity: number;
  readonly threatLevel: ThreatLevel;
  readonly emfReading: string;
  readonly emfNumeric: number;
  readonly frequencyHz: string;
  readonly temperatureDrop: string;
  readonly anomalyType: string;
  readonly verdict: string;
  readonly whisper: string;
  readonly phaseLabel: string;
  readonly checksum: string;
  readonly analyzedAt: string;
  readonly source: "HONO_SPECTRAL_CORE";
}

export interface EvidenceDossier {
  readonly classification: string;
  readonly sealCode: string;
  readonly summaryText: string;
  readonly analysis: CaptureAnalysisReport;
}

export interface HealthStatusResponse {
  readonly status: "ok";
  readonly service: string;
  readonly framework: "Hono";
  readonly environment: string;
  readonly timestamp: string;
}

export interface ErrorResponse {
  readonly error: string;
}
