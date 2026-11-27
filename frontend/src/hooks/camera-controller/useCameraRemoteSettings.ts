import { useCallback, useEffect, useState } from "react";

import { DEFAULT_SCENE_PROFILES } from "../../constants/theme";
import {
  fetchCameraSettings,
  syncCameraSettings,
} from "../../services/api/paranormalApiService";
import { hapticsService } from "../../services/haptics/hapticsService";
import type {
  FlashMode,
  PhotoQuality,
  RemoteCameraSettings,
  SceneProfile,
  TimerSeconds,
} from "../../types/camera";

export interface UseCameraRemoteSettingsResult {
  readonly flash: FlashMode;
  readonly enableTorch: boolean;
  readonly timerSeconds: TimerSeconds;
  readonly photoQuality: PhotoQuality;
  readonly showFilterBar: boolean;
  readonly showParanormalOverlay: boolean;
  readonly showGuides: boolean;
  readonly mirrorFront: boolean;
  readonly activeProfileId: string;
  readonly sceneProfiles: SceneProfile[];
  readonly setFlash: (value: FlashMode) => void;
  readonly setEnableTorch: (value: boolean) => void;
  readonly setTimerSeconds: (value: TimerSeconds) => void;
  readonly setPhotoQuality: (value: PhotoQuality) => void;
  readonly setShowFilterBar: (value: boolean) => void;
  readonly setShowParanormalOverlay: (value: boolean) => void;
  readonly setShowGuides: (value: boolean) => void;
  readonly setMirrorFront: (value: boolean) => void;
  readonly setActiveProfileId: (value: string) => void;
}

function updateAndSync<K extends keyof RemoteCameraSettings>(
  setter: (value: NonNullable<RemoteCameraSettings[K]>) => void,
  key: K,
  value: NonNullable<RemoteCameraSettings[K]>,
): void {
  hapticsService.selection();
  setter(value);
  syncCameraSettings({ [key]: value } as RemoteCameraSettings);
}

export function useCameraRemoteSettings(
  onHydrateOptics: (zoom?: number, exposureBias?: number) => void,
): UseCameraRemoteSettingsResult {
  const [flash, setFlashState] = useState<FlashMode>("off");
  const [enableTorch, setEnableTorchState] = useState(false);
  const [timerSeconds, setTimerSecondsState] = useState<TimerSeconds>(0);
  const [photoQuality, setPhotoQualityState] = useState<PhotoQuality>("high");
  const [showFilterBar, setShowFilterBarState] = useState(true);
  const [showParanormalOverlay, setShowParanormalOverlayState] = useState(true);
  const [showGuides, setShowGuidesState] = useState(true);
  const [mirrorFront, setMirrorFrontState] = useState(true);
  const [activeProfileId, setActiveProfileId] = useState("exploracion");
  const [sceneProfiles, setSceneProfiles] = useState<SceneProfile[]>(
    DEFAULT_SCENE_PROFILES,
  );

  useEffect(() => {
    let mounted = true;
    fetchCameraSettings().then(({ settings, profiles }) => {
      if (!mounted) return;
      if (profiles?.length) setSceneProfiles(profiles);
      if (!settings) return;
      if (settings.flash) setFlashState(settings.flash);
      if (typeof settings.enableTorch === "boolean") {
        setEnableTorchState(settings.enableTorch);
      }
      if (typeof settings.timerSeconds === "number") {
        setTimerSecondsState(settings.timerSeconds);
      }
      if (settings.photoQuality) setPhotoQualityState(settings.photoQuality);
      onHydrateOptics(settings.zoom, settings.exposureBias);
      if (typeof settings.showFilterBar === "boolean") {
        setShowFilterBarState(settings.showFilterBar);
      }
      if (typeof settings.showParanormalOverlay === "boolean") {
        setShowParanormalOverlayState(settings.showParanormalOverlay);
      }
      if (typeof settings.showGuides === "boolean") {
        setShowGuidesState(settings.showGuides);
      }
      if (typeof settings.mirrorFront === "boolean") {
        setMirrorFrontState(settings.mirrorFront);
      }
      if (settings.activeProfileId) {
        setActiveProfileId(settings.activeProfileId);
      }
    });
    return () => {
      mounted = false;
    };
  }, [onHydrateOptics]);

  const setFlash = useCallback(
    (v: FlashMode) => updateAndSync(setFlashState, "flash", v),
    [],
  );
  const setEnableTorch = useCallback(
    (v: boolean) => updateAndSync(setEnableTorchState, "enableTorch", v),
    [],
  );
  const setTimerSeconds = useCallback(
    (v: TimerSeconds) => updateAndSync(setTimerSecondsState, "timerSeconds", v),
    [],
  );
  const setPhotoQuality = useCallback(
    (v: PhotoQuality) => updateAndSync(setPhotoQualityState, "photoQuality", v),
    [],
  );
  const setShowFilterBar = useCallback(
    (v: boolean) => updateAndSync(setShowFilterBarState, "showFilterBar", v),
    [],
  );
  const setShowParanormalOverlay = useCallback(
    (v: boolean) =>
      updateAndSync(setShowParanormalOverlayState, "showParanormalOverlay", v),
    [],
  );
  const setShowGuides = useCallback(
    (v: boolean) => updateAndSync(setShowGuidesState, "showGuides", v),
    [],
  );
  const setMirrorFront = useCallback(
    (v: boolean) => updateAndSync(setMirrorFrontState, "mirrorFront", v),
    [],
  );

  return {
    flash,
    enableTorch,
    timerSeconds,
    photoQuality,
    showFilterBar,
    showParanormalOverlay,
    showGuides,
    mirrorFront,
    activeProfileId,
    sceneProfiles,
    setFlash,
    setEnableTorch,
    setTimerSeconds,
    setPhotoQuality,
    setShowFilterBar,
    setShowParanormalOverlay,
    setShowGuides,
    setMirrorFront,
    setActiveProfileId,
  };
}
