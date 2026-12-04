import type { VideoQuality } from "../../services/video/videoCapturePolicy";
import { useCallback, useEffect, useState, type RefObject } from "react";

import { CAMERA_MODES } from "../../constants/theme";
import { hapticsService } from "../../services/haptics/hapticsService";
import { deleteTempFileQuietly } from "../../services/skia-photo/skiaDataLoader";
import type {
  CameraFacing,
  CameraMode,
  CameraRuntimeSnapshot,
  CapturedPhotoInfo,
  VideoEffect,
} from "../../types/camera";

export interface UseCameraSessionUiStateResult {
  readonly videoQuality: VideoQuality;
  readonly setVideoQuality: (quality: VideoQuality) => void;
  readonly facing: CameraFacing;
  readonly mode: CameraMode;
  readonly videoMuted: boolean;
  readonly videoEffect: VideoEffect;
  readonly settingsVisible: boolean;
  readonly lastPhoto: CapturedPhotoInfo | null;
  readonly previewModalVisible: boolean;
  readonly setMode: (mode: CameraMode) => void;
  readonly setLastPhoto: (photo: CapturedPhotoInfo | null) => void;
  readonly toggleVideoMute: () => void;
  readonly selectVideoEffect: (value: VideoEffect) => void;
  readonly selectMode: (nextMode: CameraMode) => void;
  readonly toggleCameraFacing: () => void;
  readonly openSettings: () => void;
  readonly closeSettings: () => void;
  readonly openPhotoPreview: () => void;
  readonly closePhotoPreview: () => void;
}

export function useCameraSessionUiState(
  runtimeRef: RefObject<CameraRuntimeSnapshot>,
  onCameraReadyChange: (ready: boolean) => void,
): UseCameraSessionUiStateResult {
  const [facing, setFacing] = useState<CameraFacing>("back");
  const [mode, setMode] = useState<CameraMode>(CAMERA_MODES.PICTURE);
  const [videoQuality, updateVideoQuality] = useState<VideoQuality>("1080p");
  const [videoMuted, setVideoMuted] = useState(false);
  const [videoEffect, setVideoEffect] = useState<VideoEffect>("vhs");
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [lastPhoto, setLastPhoto] = useState<CapturedPhotoInfo | null>(null);
  const [previewModalVisible, setPreviewModalVisible] = useState(false);

  useEffect(
    () => () => deleteTempFileQuietly(runtimeRef.current.lastPhoto?.uri),
    [runtimeRef],
  );

  const setVideoQuality = useCallback(
    (value: VideoQuality) => {
      if (runtimeRef.current.isBusy || runtimeRef.current.isRecording) return;
      if (value !== "720p" && value !== "1080p") return;
      if (value === videoQuality) return;
      if (runtimeRef.current.mode === "video") onCameraReadyChange(false);
      updateVideoQuality(value);
    },
    [runtimeRef, onCameraReadyChange, videoQuality],
  );

  const toggleVideoMute = useCallback(() => {
    if (!runtimeRef.current.isRecording && !runtimeRef.current.isBusy) {
      setVideoMuted((v) => !v);
    }
  }, [runtimeRef]);

  const selectVideoEffect = useCallback(
    (value: VideoEffect) => {
      if (
        !runtimeRef.current.isRecording &&
        !runtimeRef.current.isBusy &&
        (value === "vhs" || value === "night")
      ) {
        setVideoEffect(value);
      }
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
    if (runtimeRef.current.isBusy || runtimeRef.current.isRecording) return;
    hapticsService.selection();
    setSettingsVisible(true);
  }, [runtimeRef]);

  const closeSettings = useCallback(() => setSettingsVisible(false), []);

  const openPhotoPreview = useCallback(() => {
    if (
      !runtimeRef.current.isBusy &&
      !runtimeRef.current.isRecording &&
      runtimeRef.current.lastPhoto?.uri
    ) {
      hapticsService.selection();
      setPreviewModalVisible(true);
    }
  }, [runtimeRef]);

  const closePhotoPreview = useCallback(
    () => setPreviewModalVisible(false),
    [],
  );

  return {
    videoQuality,
    setVideoQuality,
    facing,
    mode,
    videoMuted,
    videoEffect,
    settingsVisible,
    lastPhoto,
    previewModalVisible,
    setMode,
    setLastPhoto,
    toggleVideoMute,
    selectVideoEffect,
    selectMode,
    toggleCameraFacing,
    openSettings,
    closeSettings,
    openPhotoPreview,
    closePhotoPreview,
  };
}
