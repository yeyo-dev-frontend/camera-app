import { useCallback, useEffect, useMemo, useRef } from "react";

import { syncCameraSettings } from "../../services/api/paranormalApiService";
import { isMlKitFaceDetectorAvailable } from "../../services/face-detection/mlKitFaceDetector";
import { hapticsService } from "../../services/haptics/hapticsService";
import type {
  CameraControllerActions,
  CameraControllerAnimations,
  CameraControllerHandle,
  CameraControllerResult,
  CameraRuntimeSnapshot,
  FaceEffectMode,
} from "../../types/camera";
import { useCameraFilters } from "../camera-filters/useCameraFilters";
import { useDarkToast } from "../toast/useDarkToast";
import { useCameraPermissionSync } from "./useCameraPermissionSync";
import { useCameraOperationState } from "./useCameraOperationState";
import { useCameraReadyState } from "./useCameraReadyState";
import { useCameraSettingsState } from "./useCameraSettingsState";
import { usePhotoCaptureAction } from "./usePhotoCaptureAction";
import { useRecordingPulse } from "./useRecordingPulse";
import { useVideoRecordAction } from "./useVideoRecordAction";

export function useCameraController(): CameraControllerResult {
  const cameraRef = useRef<CameraControllerHandle | null>(null);
  const runtimeRef = useRef<CameraRuntimeSnapshot>({});
  const {
    isBusy,
    isRecording,
    capturePhase,
    setIsBusy,
    setIsRecording,
    setCapturePhase,
  } = useCameraOperationState(runtimeRef);
  const { cameraReady, onCameraReadyChange, waitForCamera } =
    useCameraReadyState();
  const { setters, ...s } = useCameraSettingsState(
    runtimeRef,
    onCameraReadyChange,
  );
  const modeRef = useRef(s.mode);
  const {
    cameraGranted,
    enableCamera,
    requestMicPermission,
    getMicPermission,
  } = useCameraPermissionSync();
  const { shutterFlashAnim, recordPulseAnim, triggerShutterBlink } =
    useRecordingPulse(isRecording);
  const { toastMessage, toastAnim, showToast } = useDarkToast();
  const {
    activeFilterId,
    activeFilter,
    filterIntensity,
    filterCollection,
    availableFilters,
    spectralPhase,
    selectFilter,
    selectFilterCollection,
    changeFilterIntensity,
  } = useCameraFilters(isBusy || isRecording);

  useEffect(() => {
    runtimeRef.current = {
      ...runtimeRef.current,
      mode: s.mode,
      activeFilterId,
      filterIntensity,
      faceEffect: s.faceEffect,
      showParanormalOverlay: s.showParanormalOverlay,
      timerSeconds: s.timerSeconds,
      photoQuality: s.photoQuality,
      lastPhoto: s.lastPhoto,
    };
    modeRef.current = s.mode;
  }, [
    s.mode,
    activeFilterId,
    filterIntensity,
    s.faceEffect,
    s.showParanormalOverlay,
    s.timerSeconds,
    s.photoQuality,
    s.lastPhoto,
  ]);

  const applySceneProfile = useCallback(
    (profileId: string) => {
      if (runtimeRef.current.isBusy || runtimeRef.current.isRecording) return;
      const profile = s.sceneProfiles.find((p) => p.id === profileId);
      if (!profile) return;
      hapticsService.mediumImpact();
      const cfg = profile.settings;
      setters.setActiveProfileId(profile.id);
      setters.setFlash(cfg.flash);
      setters.setEnableTorch(cfg.enableTorch);
      setters.setPhotoQuality(cfg.photoQuality);
      setters.setShowFilterBar(cfg.showFilterBar);
      setters.setShowParanormalOverlay(cfg.showParanormalOverlay);
      setters.setShowGuides(cfg.showGuides);
      if (cfg.recommendedFilterId) selectFilter(cfg.recommendedFilterId);
      if (typeof cfg.recommendedIntensity === "number")
        changeFilterIntensity(cfg.recommendedIntensity);
      syncCameraSettings({
        activeProfileId: profile.id,
        flash: cfg.flash,
        enableTorch: cfg.enableTorch,
        photoQuality: cfg.photoQuality,
        showFilterBar: cfg.showFilterBar,
        showParanormalOverlay: cfg.showParanormalOverlay,
        showGuides: cfg.showGuides,
      });
      showToast(`PERFIL ${profile.label} ACTIVADO`);
    },
    [s.sceneProfiles, setters, selectFilter, changeFilterIntensity, showToast],
  );

  const takePicture = usePhotoCaptureAction({
    cameraRef,
    runtimeRef,
    modeRef,
    setMode: setters.setMode,
    setIsBusy,
    setCapturePhase,
    setLastPhoto: setters.setLastPhoto,
    onCameraReadyChange,
    waitForCamera,
    triggerShutterBlink,
    showToast,
  });
  const toggleVideoRecording = useVideoRecordAction({
    videoMuted: s.videoMuted,
    videoEffect: s.videoEffect,
    cameraRef,
    runtimeRef,
    modeRef,
    setMode: setters.setMode,
    setIsBusy,
    setCapturePhase,
    setIsRecording,
    onCameraReadyChange,
    waitForCamera,
    getMicPermission,
    requestMicPermission,
    showToast,
  });

  const selectFaceEffect = useCallback(
    (value: FaceEffectMode) => {
      if (value !== "off" && !isMlKitFaceDetectorAvailable()) {
        showToast("ACTUALIZA EL APK PARA RASTREO FACIAL ML KIT");
        return;
      }
      setters.setFaceEffect(value);
    },
    [setters, showToast],
  );

  const animations = useMemo<CameraControllerAnimations>(
    () => ({ shutterFlashAnim, recordPulseAnim, toastAnim }),
    [shutterFlashAnim, recordPulseAnim, toastAnim],
  );
  const actions = useMemo<CameraControllerActions>(
    () => ({
      ...setters,
      setFaceEffect: selectFaceEffect,
      applySceneProfile,
      onCameraReadyChange,
      selectFilter,
      selectFilterCollection,
      changeFilterIntensity,
      takePicture,
      toggleVideoRecording,
    }),
    [
      setters,
      selectFaceEffect,
      applySceneProfile,
      onCameraReadyChange,
      selectFilter,
      selectFilterCollection,
      changeFilterIntensity,
      takePicture,
      toggleVideoRecording,
    ],
  );

  return {
    cameraRef,
    cameraGranted,
    enableCamera,
    animations,
    actions,
    state: {
      ...s,
      activeFilterId,
      activeFilter,
      filterIntensity,
      filterCollection,
      availableFilters,
      spectralPhase,
      isRecording,
      isBusy,
      capturePhase,
      cameraReady,
      toastMessage,
    },
  };
}
