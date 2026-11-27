import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type RefObject,
} from "react";

import { CAMERA_MODES, DEFAULT_SCENE_PROFILES } from "../../constants/theme";
import {
  fetchCameraSettings,
  syncCameraSettings,
} from "../../services/api/paranormalApiService";
import { hapticsService } from "../../services/haptics/hapticsService";
import { deleteTempFileQuietly } from "../../services/skia-photo/skiaDataLoader";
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
import {
  clampExposureBias,
  clampZoomFactor,
} from "../../utils/cameraHardwareControls";

export interface UseCameraSettingsStateResult {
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
  const [facing, setFacing] = useState<CameraFacing>("back");
  const [mode, setMode] = useState<CameraMode>(CAMERA_MODES.PICTURE);
  const [videoMuted, setVideoMuted] = useState(false);
  const [videoEffect, setVideoEffect] = useState<VideoEffect>("vhs");
  const [flash, setFlashState] = useState<FlashMode>("off");
  const [enableTorch, setEnableTorchState] = useState(false);
  const [timerSeconds, setTimerSecondsState] = useState<TimerSeconds>(0);
  const [photoQuality, setPhotoQualityState] = useState<PhotoQuality>("high");
  const [zoom, setZoomState] = useState<number>(1);
  const [exposureBias, setExposureBiasState] = useState<number>(0);
  const [faceEffect, setFaceEffectState] = useState<FaceEffectMode>("off");
  const [showFilterBar, setShowFilterBarState] = useState(true);
  const [showParanormalOverlay, setShowParanormalOverlayState] = useState(true);
  const [showGuides, setShowGuidesState] = useState(true);
  const [mirrorFront, setMirrorFrontState] = useState(true);
  const [activeProfileId, setActiveProfileId] = useState("exploracion");
  const [sceneProfiles, setSceneProfiles] = useState<SceneProfile[]>(
    DEFAULT_SCENE_PROFILES,
  );
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [lastPhoto, setLastPhoto] = useState<CapturedPhotoInfo | null>(null);
  const [previewModalVisible, setPreviewModalVisible] = useState(false);

  useEffect(
    () => () => deleteTempFileQuietly(runtimeRef.current.lastPhoto?.uri),
    [runtimeRef],
  );

  useEffect(() => {
    let mounted = true;
    fetchCameraSettings().then(({ settings, profiles }) => {
      if (!mounted) return;
      if (profiles?.length) setSceneProfiles(profiles);
      if (settings) {
        if (settings.flash) setFlashState(settings.flash);
        if (typeof settings.enableTorch === "boolean")
          setEnableTorchState(settings.enableTorch);
        if (typeof settings.timerSeconds === "number")
          setTimerSecondsState(settings.timerSeconds);
        if (settings.photoQuality) setPhotoQualityState(settings.photoQuality);
        if (typeof settings.zoom === "number")
          setZoomState(clampZoomFactor(settings.zoom));
        if (typeof settings.exposureBias === "number")
          setExposureBiasState(clampExposureBias(settings.exposureBias));
        if (typeof settings.showFilterBar === "boolean")
          setShowFilterBarState(settings.showFilterBar);
        if (typeof settings.showParanormalOverlay === "boolean")
          setShowParanormalOverlayState(settings.showParanormalOverlay);
        if (typeof settings.showGuides === "boolean")
          setShowGuidesState(settings.showGuides);
        if (typeof settings.mirrorFront === "boolean")
          setMirrorFrontState(settings.mirrorFront);
        if (settings.activeProfileId)
          setActiveProfileId(settings.activeProfileId);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const setFlash = useCallback((value: FlashMode) => {
    hapticsService.selection();
    setFlashState(value);
    syncCameraSettings({ flash: value });
  }, []);

  const setEnableTorch = useCallback((value: boolean) => {
    hapticsService.selection();
    setEnableTorchState(value);
    syncCameraSettings({ enableTorch: value });
  }, []);

  const setTimerSeconds = useCallback((value: TimerSeconds) => {
    hapticsService.selection();
    setTimerSecondsState(value);
    syncCameraSettings({ timerSeconds: value });
  }, []);

  const setPhotoQuality = useCallback((value: PhotoQuality) => {
    hapticsService.selection();
    setPhotoQualityState(value);
    syncCameraSettings({ photoQuality: value });
  }, []);

  const setZoom = useCallback((value: number) => {
    const next = clampZoomFactor(value);
    hapticsService.selection();
    setZoomState(next);
    syncCameraSettings({ zoom: next });
  }, []);

  const stepZoom = useCallback((delta: number) => {
    hapticsService.selection();
    setZoomState((prev) => {
      const next = clampZoomFactor(prev + delta);
      syncCameraSettings({ zoom: next });
      return next;
    });
  }, []);

  const setExposureBias = useCallback((value: number) => {
    const next = clampExposureBias(value);
    hapticsService.selection();
    setExposureBiasState(next);
    syncCameraSettings({ exposureBias: next });
  }, []);

  const stepExposureBias = useCallback((delta: number) => {
    hapticsService.selection();
    setExposureBiasState((prev) => {
      const next = clampExposureBias(prev + delta);
      syncCameraSettings({ exposureBias: next });
      return next;
    });
  }, []);

  const resetOptics = useCallback(() => {
    hapticsService.selection();
    setZoomState(1);
    setExposureBiasState(0);
    setFaceEffectState("off");
    syncCameraSettings({ zoom: 1, exposureBias: 0 });
  }, []);

  const setFaceEffect = useCallback((value: FaceEffectMode) => {
    hapticsService.selection();
    setFaceEffectState(value);
  }, []);

  const setShowFilterBar = useCallback((value: boolean) => {
    hapticsService.selection();
    setShowFilterBarState(value);
    syncCameraSettings({ showFilterBar: value });
  }, []);

  const setShowParanormalOverlay = useCallback((value: boolean) => {
    hapticsService.selection();
    setShowParanormalOverlayState(value);
    syncCameraSettings({ showParanormalOverlay: value });
  }, []);

  const setShowGuides = useCallback((value: boolean) => {
    hapticsService.selection();
    setShowGuidesState(value);
    syncCameraSettings({ showGuides: value });
  }, []);

  const setMirrorFront = useCallback((value: boolean) => {
    hapticsService.selection();
    setMirrorFrontState(value);
    syncCameraSettings({ mirrorFront: value });
  }, []);

  const toggleVideoMute = useCallback(() => {
    if (!runtimeRef.current.isRecording && !runtimeRef.current.isBusy)
      setVideoMuted((v) => !v);
  }, [runtimeRef]);
  const selectVideoEffect = useCallback(
    (value: VideoEffect) => {
      if (
        !runtimeRef.current.isRecording &&
        !runtimeRef.current.isBusy &&
        (value === "vhs" || value === "night")
      )
        setVideoEffect(value);
    },
    [runtimeRef],
  );
  const selectMode = useCallback(
    (nextMode: CameraMode) => {
      const { isRecording, isBusy, mode: cur } = runtimeRef.current;
      if (isRecording || isBusy || cur === nextMode) return;
      hapticsService.selection();
      onCameraReadyChange(false);
      setMode(nextMode);
    },
    [runtimeRef, onCameraReadyChange],
  );
  const toggleCameraFacing = useCallback(() => {
    if (runtimeRef.current.isRecording || runtimeRef.current.isBusy) return;
    hapticsService.selection();
    onCameraReadyChange(false);
    setFacing((cur) => (cur === "back" ? "front" : "back"));
  }, [runtimeRef, onCameraReadyChange]);
  const openSettings = useCallback(() => {
    hapticsService.selection();
    setSettingsVisible(true);
  }, []);
  const closeSettings = useCallback(() => setSettingsVisible(false), []);
  const openPhotoPreview = useCallback(() => {
    if (runtimeRef.current.lastPhoto?.uri) {
      hapticsService.selection();
      setPreviewModalVisible(true);
    }
  }, [runtimeRef]);
  const closePhotoPreview = useCallback(
    () => setPreviewModalVisible(false),
    [],
  );

  const setters = useMemo<CameraSettingsSetters>(
    () => ({
      toggleVideoMute,
      selectVideoEffect,
      setMode,
      setFlash,
      setEnableTorch,
      setTimerSeconds,
      setPhotoQuality,
      setZoom,
      stepZoom,
      setExposureBias,
      stepExposureBias,
      setFaceEffect,
      resetOptics,
      setShowFilterBar,
      setShowParanormalOverlay,
      setShowGuides,
      setMirrorFront,
      setActiveProfileId,
      setLastPhoto,
      selectMode,
      toggleCameraFacing,
      openSettings,
      closeSettings,
      openPhotoPreview,
      closePhotoPreview,
    }),
    [
      toggleVideoMute,
      selectVideoEffect,
      setFlash,
      setEnableTorch,
      setTimerSeconds,
      setPhotoQuality,
      setZoom,
      stepZoom,
      setExposureBias,
      stepExposureBias,
      setFaceEffect,
      resetOptics,
      setShowFilterBar,
      setShowParanormalOverlay,
      setShowGuides,
      setMirrorFront,
      selectMode,
      toggleCameraFacing,
      openSettings,
      closeSettings,
      openPhotoPreview,
      closePhotoPreview,
    ],
  );
  return {
    videoMuted,
    videoEffect,
    facing,
    mode,
    flash,
    enableTorch,
    timerSeconds,
    photoQuality,
    zoom,
    exposureBias,
    faceEffect,
    showFilterBar,
    showParanormalOverlay,
    showGuides,
    mirrorFront,
    activeProfileId,
    sceneProfiles,
    settingsVisible,
    lastPhoto,
    previewModalVisible,
    setters,
  };
}
