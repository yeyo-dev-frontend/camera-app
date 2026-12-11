import type { RefObject } from "react";
import type { Animated } from "react-native";

import type { CapturePhase } from "./capture";
import type { DetectedFaceLandmarks, FaceEffectMode } from "./faceDetection";
import type {
  FilterCollectionKey,
  FilterPreset,
  ResolvedFilter,
} from "./filters";
import type { ParanormalPhase } from "./paranormal";
import type { CapturedEntityMetadata } from "./paranormalEntity";

export type { FaceEffectMode };

export type CameraMode = "picture" | "video";
export type CameraFacing = "back" | "front";
export type FlashMode = "off" | "on" | "auto";
export type TimerSeconds = 0 | 3 | 5;
export type PhotoQuality = "standard" | "high" | "max";
export type VideoEffect = "vhs" | "night";
export type VideoQuality = "720p" | "1080p";
export type CameraOrientation = "up" | "down" | "left" | "right";

export interface SegmentedOption<T = string | number> {
  readonly key: T;
  readonly label: string;
}

export interface PhotoQualityConfigItem {
  readonly sensorQuality: number;
  readonly maxDimension: number;
  readonly jpegQuality: number;
}

export interface SceneProfileSettings {
  readonly flash: FlashMode;
  readonly enableTorch: boolean;
  readonly photoQuality: PhotoQuality;
  readonly showFilterBar: boolean;
  readonly showParanormalOverlay: boolean;
  readonly showGuides: boolean;
  readonly recommendedFilterId?: string;
  readonly recommendedIntensity?: number;
}

export interface SceneProfile {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly settings: SceneProfileSettings;
}

export interface RemoteCameraSettings {
  readonly flash?: FlashMode;
  readonly enableTorch?: boolean;
  readonly timerSeconds?: TimerSeconds;
  readonly photoQuality?: PhotoQuality;
  readonly zoom?: number;
  readonly exposureBias?: number;
  readonly showFilterBar?: boolean;
  readonly showParanormalOverlay?: boolean;
  readonly showGuides?: boolean;
  readonly mirrorFront?: boolean;
  readonly activeProfileId?: string;
}

export interface CameraSettingsResponse {
  readonly settings: RemoteCameraSettings | null;
  readonly profiles: SceneProfile[];
}

export interface CapturedPhotoInfo {
  readonly uri: string;
  readonly filterId: string;
  readonly intensity: number;
  readonly showParanormalOverlay: boolean;
  readonly filterName: string;
  readonly entity?: CapturedEntityMetadata | null;
  readonly faceEffect?: FaceEffectMode;
}

export interface FocusPoint2D {
  readonly x: number;
  readonly y: number;
}

export interface FocusViewPoint extends FocusPoint2D {
  readonly width: number;
  readonly height: number;
}

export interface FocusPointState extends FocusPoint2D {
  readonly focused: boolean;
}

export interface NormalizeFocusOptions {
  readonly width: number;
  readonly height: number;
  readonly orientation?: string;
  readonly isMirrored?: boolean;
  readonly flipHorizontal?: boolean;
  readonly frameWidth?: number;
  readonly frameHeight?: number;
}

export interface CameraCaptureResult {
  readonly uri: string;
  readonly flipHorizontal?: boolean;
  readonly liveFace?: DetectedFaceLandmarks | null;
  /** How old `liveFace` was when the shutter fired. */
  readonly liveFaceAgeMs?: number;
}

export interface VideoRecordResult {
  readonly uri: string;
}

export interface CameraControllerHandle {
  takePictureAsync?: (options?: {
    quality?: number;
    /** Date.now() of the shutter tap, to judge how current the live face is. */
    requestedAt?: number;
  }) => Promise<CameraCaptureResult | undefined>;
  recordAsync?: (
    options?: Record<string, unknown>,
  ) => Promise<VideoRecordResult | undefined>;
  stopRecording?: () => void | Promise<void>;
  focusAtPoint?: (point: FocusViewPoint) => Promise<boolean>;
}

export interface CameraRuntimeSnapshot {
  isRecording?: boolean;
  isBusy?: boolean;
  mode?: CameraMode;
  activeFilterId?: string;
  filterIntensity?: number;
  faceEffect?: FaceEffectMode;
  showParanormalOverlay?: boolean;
  timerSeconds?: TimerSeconds;
  photoQuality?: PhotoQuality;
  lastPhoto?: CapturedPhotoInfo | null;
}

export interface CameraSettingsSetters {
  readonly setVideoQuality: (quality: VideoQuality) => void;
  readonly toggleVideoMute: () => void;
  readonly selectVideoEffect: (value: VideoEffect) => void;
  readonly setMode: (mode: CameraMode) => void;
  readonly setFlash: (value: FlashMode) => void;
  readonly setEnableTorch: (value: boolean) => void;
  readonly setTimerSeconds: (value: TimerSeconds) => void;
  readonly setPhotoQuality: (value: PhotoQuality) => void;
  readonly setZoom: (value: number) => void;
  readonly stepZoom: (delta: number) => void;
  readonly setExposureBias: (value: number) => void;
  readonly stepExposureBias: (delta: number) => void;
  readonly setFaceEffect: (value: FaceEffectMode) => void;
  readonly resetOptics: () => void;
  readonly setShowFilterBar: (value: boolean) => void;
  readonly setShowParanormalOverlay: (value: boolean) => void;
  readonly setShowGuides: (value: boolean) => void;
  readonly setMirrorFront: (value: boolean) => void;
  readonly setActiveProfileId: (value: string) => void;
  readonly setLastPhoto: (value: CapturedPhotoInfo | null) => void;
  readonly selectMode: (nextMode: CameraMode) => void;
  readonly toggleCameraFacing: () => void;
  readonly openSettings: () => void;
  readonly closeSettings: () => void;
  readonly openPhotoPreview: () => void;
  readonly closePhotoPreview: () => void;
}

export interface CameraControllerActions extends CameraSettingsSetters {
  readonly applySceneProfile: (profileId: string) => void;
  readonly onCameraReadyChange: (ready: boolean) => void;
  readonly selectFilter: (id: string) => void;
  readonly selectFilterCollection: (collection: FilterCollectionKey) => void;
  readonly changeFilterIntensity: (value: number) => void;
  readonly takePicture: () => Promise<void>;
  readonly toggleVideoRecording: () => Promise<void>;
}

export interface CameraControllerAnimations {
  readonly shutterFlashAnim: Animated.Value;
  readonly recordPulseAnim: Animated.Value;
  readonly toastAnim: Animated.Value;
}

export interface CameraControllerState {
  readonly videoQuality: VideoQuality;
  readonly capturePhase: CapturePhase;
  readonly videoMuted: boolean;
  readonly videoEffect: VideoEffect;
  readonly facing: CameraFacing;
  readonly mode: CameraMode;
  readonly flash: FlashMode;
  readonly enableTorch: boolean;
  readonly timerSeconds: TimerSeconds;
  readonly photoQuality: PhotoQuality;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly faceEffect: FaceEffectMode;
  readonly showFilterBar: boolean;
  readonly showParanormalOverlay: boolean;
  readonly showGuides: boolean;
  readonly mirrorFront: boolean;
  readonly activeProfileId: string;
  readonly sceneProfiles: SceneProfile[];
  readonly settingsVisible: boolean;
  readonly lastPhoto: CapturedPhotoInfo | null;
  readonly previewModalVisible: boolean;
  readonly activeFilterId: string;
  readonly activeFilter: ResolvedFilter;
  readonly filterIntensity: number;
  readonly filterCollection: FilterCollectionKey;
  readonly availableFilters: FilterPreset[];
  readonly spectralPhase: ParanormalPhase | null;
  readonly isRecording: boolean;
  readonly isBusy: boolean;
  readonly cameraReady: boolean;
  readonly toastMessage: string | null;
}

export interface CameraControllerResult {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly cameraGranted: boolean;
  readonly enableCamera: () => Promise<void>;
  readonly animations: CameraControllerAnimations;
  readonly actions: CameraControllerActions;
  readonly state: CameraControllerState;
}
