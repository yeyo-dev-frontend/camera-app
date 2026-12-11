import type { FaceEffectMode } from "./faceDetection";
import type { FilterPreset } from "./filters";
import type {
  EntityAnchorSide,
  ParanormalEntityId,
  ShotFraming,
} from "./paranormalEntity";

export type ThreatLevel = "CRÍTICO" | "ALTO" | "MODERADO" | "LATENTE";

export type ParanormalPhaseCode =
  "WITCHING_HOUR" | "NOCTURNAL_THRESHOLD" | "TWILIGHT_DRIFT" | "DIURNAL_ECHO";

export interface ParanormalPhase {
  readonly code: ParanormalPhaseCode | string;
  readonly label: string;
  readonly baseEmfFloor: number;
  readonly intensityMultiplier: number;
}

export interface PhotoSignature {
  readonly fileSize: number;
  readonly byteSignature: string;
}

export interface ParanormalReport {
  readonly caseId: string;
  readonly filterId: string;
  readonly filterName: string;
  readonly intensity: number;
  readonly threatLevel: ThreatLevel | string;
  readonly emfReading: string;
  readonly emfNumeric?: number;
  readonly frequencyHz: string;
  readonly temperatureDrop: string;
  readonly anomalyType: string;
  readonly verdict: string;
  readonly whisper?: string;
  readonly phaseLabel?: string;
  readonly checksum: string;
  readonly analyzedAt?: string;
  readonly source?: string;
}

export interface RemoteFrequenciesResult {
  readonly online: boolean;
  readonly phase: ParanormalPhase | null;
  readonly presets: FilterPreset[];
}

export interface AnalyzeCaptureRequest {
  readonly photoUri?: string | null;
  readonly filterId?: string;
  readonly filterName?: string;
  readonly intensity?: number;
  readonly showParanormalOverlay?: boolean;
  readonly entityId?: ParanormalEntityId | null;
  readonly entitySide?: EntityAnchorSide | null;
  readonly shotFraming?: ShotFraming | null;
  readonly faceEffect?: FaceEffectMode;
  readonly report?: ParanormalReport | null;
}

export interface CaptureSpectralScanParams {
  readonly photoUri?: string | null;
  readonly filterId: string;
  readonly filterName: string;
  readonly intensity: number;
  readonly showParanormalOverlay: boolean;
  readonly entityId?: ParanormalEntityId | null;
  readonly entitySide?: EntityAnchorSide | null;
  readonly shotFraming?: ShotFraming | null;
  readonly faceEffect?: FaceEffectMode;
}
