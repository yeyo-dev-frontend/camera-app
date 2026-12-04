import type { VideoQuality } from "../../services/video/videoCapturePolicy";
import { useMemo, type RefObject } from "react";

import type {
  CameraFacing,
  CameraMode,
  CameraRuntimeSnapshot,
  CameraSettingsSetters,
  CapturedPhotoInfo,
  FaceEffectMode,
  FlashMode,
  PhotoQuality,
  SceneProfile,
  TimerSeconds,
  VideoEffect,
} from "../../types/camera";
import { useCameraOpticsState } from "./useCameraOpticsState";
import { useCameraRemoteSettings } from "./useCameraRemoteSettings";
import { useCameraSessionUiState } from "./useCameraSessionUiState";

export interface UseCameraSettingsStateResult {
  readonly videoQuality: VideoQuality;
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
  readonly setters: CameraSettingsSetters;
}

export function useCameraSettingsState(
  runtimeRef: RefObject<CameraRuntimeSnapshot>,
  onCameraReadyChange: (ready: boolean) => void,
): UseCameraSettingsStateResult {
  const optics = useCameraOpticsState();
  const remote = useCameraRemoteSettings(optics.hydrateOptics);
  const sessionUi = useCameraSessionUiState(runtimeRef, onCameraReadyChange);

  const setters = useMemo<CameraSettingsSetters>(
    () => ({
      setVideoQuality: sessionUi.setVideoQuality,
      toggleVideoMute: sessionUi.toggleVideoMute,
      selectVideoEffect: sessionUi.selectVideoEffect,
      setMode: sessionUi.setMode,
      setFlash: remote.setFlash,
      setEnableTorch: remote.setEnableTorch,
      setTimerSeconds: remote.setTimerSeconds,
      setPhotoQuality: remote.setPhotoQuality,
      setZoom: optics.setZoom,
      stepZoom: optics.stepZoom,
      setExposureBias: optics.setExposureBias,
      stepExposureBias: optics.stepExposureBias,
      setFaceEffect: optics.setFaceEffect,
      resetOptics: optics.resetOptics,
      setShowFilterBar: remote.setShowFilterBar,
      setShowParanormalOverlay: remote.setShowParanormalOverlay,
      setShowGuides: remote.setShowGuides,
      setMirrorFront: remote.setMirrorFront,
      setActiveProfileId: remote.setActiveProfileId,
      setLastPhoto: sessionUi.setLastPhoto,
      selectMode: sessionUi.selectMode,
      toggleCameraFacing: sessionUi.toggleCameraFacing,
      openSettings: sessionUi.openSettings,
      closeSettings: sessionUi.closeSettings,
      openPhotoPreview: sessionUi.openPhotoPreview,
      closePhotoPreview: sessionUi.closePhotoPreview,
    }),
    [
      sessionUi.setVideoQuality,
      sessionUi.toggleVideoMute,
      sessionUi.selectVideoEffect,
      sessionUi.setMode,
      remote.setFlash,
      remote.setEnableTorch,
      remote.setTimerSeconds,
      remote.setPhotoQuality,
      optics.setZoom,
      optics.stepZoom,
      optics.setExposureBias,
      optics.stepExposureBias,
      optics.setFaceEffect,
      optics.resetOptics,
      remote.setShowFilterBar,
      remote.setShowParanormalOverlay,
      remote.setShowGuides,
      remote.setMirrorFront,
      remote.setActiveProfileId,
      sessionUi.setLastPhoto,
      sessionUi.selectMode,
      sessionUi.toggleCameraFacing,
      sessionUi.openSettings,
      sessionUi.closeSettings,
      sessionUi.openPhotoPreview,
      sessionUi.closePhotoPreview,
    ],
  );

  return {
    videoQuality: sessionUi.videoQuality,
    videoMuted: sessionUi.videoMuted,
    videoEffect: sessionUi.videoEffect,
    facing: sessionUi.facing,
    mode: sessionUi.mode,
    flash: remote.flash,
    enableTorch: remote.enableTorch,
    timerSeconds: remote.timerSeconds,
    photoQuality: remote.photoQuality,
    zoom: optics.zoom,
    exposureBias: optics.exposureBias,
    faceEffect: optics.faceEffect,
    showFilterBar: remote.showFilterBar,
    showParanormalOverlay: remote.showParanormalOverlay,
    showGuides: remote.showGuides,
    mirrorFront: remote.mirrorFront,
    activeProfileId: remote.activeProfileId,
    sceneProfiles: remote.sceneProfiles,
    settingsVisible: sessionUi.settingsVisible,
    lastPhoto: sessionUi.lastPhoto,
    previewModalVisible: sessionUi.previewModalVisible,
    setters,
  };
}
