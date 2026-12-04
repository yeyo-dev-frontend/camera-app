import type { VideoQuality } from "../../../services/video/videoCapturePolicy";
import React, { type RefObject } from "react";
import type { Animated } from "react-native";

import { useViewfinderFrame } from "../../../hooks/camera-focus/useViewfinderFrame";
import type {
  CameraControllerHandle,
  CameraFacing,
  CameraMode,
  CapturedPhotoInfo,
  FaceEffectMode,
  FlashMode,
  PhotoQuality,
  VideoEffect,
} from "../../../types/camera";
import type { FilterPreset, ResolvedFilter } from "../../../types/filters";
import { Box } from "../../atoms";
import { OpticsControlBar } from "../../molecules/optics-controls/OpticsControlBar";
import { DarkToastBanner } from "../../molecules/viewfinder-status/DarkToastBanner";
import { LastPhotoThumb } from "../../molecules/viewfinder-status/LastPhotoThumb";
import { ShutterBlinkOverlay } from "../../molecules/viewfinder-status/ShutterBlinkOverlay";
import { FilterSelectorBar } from "../filter-bar/FilterSelectorBar";
import { VideoHud } from "../video-hud/VideoHud";
import { ViewfinderFeed } from "./ViewfinderFeed";

export interface CameraViewfinderProps {
  readonly cameraReady: boolean;
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly facing: CameraFacing;
  readonly mode: CameraMode;
  readonly flash: FlashMode;
  readonly photoQuality: PhotoQuality;
  readonly videoQuality: VideoQuality;
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly faceEffect?: FaceEffectMode;
  readonly onSelectZoom: (value: number) => void;
  readonly onStepZoom: (delta: number) => void;
  readonly onSelectExposureBias: (value: number) => void;
  readonly onStepExposureBias: (delta: number) => void;
  readonly onSelectFaceEffect?: (value: FaceEffectMode) => void;
  readonly onResetOptics: () => void;
  readonly mirrorFront: boolean;
  readonly activeFilter: ResolvedFilter;
  readonly activeFilterId: string;
  readonly availableFilters: FilterPreset[];
  readonly filterIntensity: number;
  readonly onChangeFilterIntensity: (value: number) => void;
  readonly showFilterBar: boolean;
  readonly onSelectFilter: (filterId: string) => void;
  readonly showParanormalOverlay: boolean;
  readonly showGuides: boolean;
  readonly lastPhoto: CapturedPhotoInfo | null;
  readonly onOpenPhotoPreview: () => void;
  readonly isRecording: boolean;
  readonly isBusy: boolean;
  readonly shutterFlashAnim: Animated.Value;
  readonly toastMessage: string | null;
  readonly toastAnim: Animated.Value;
  readonly onReadyChange: (ready: boolean) => void;
  readonly videoMuted: boolean;
  readonly onToggleVideoMute: () => void;
  readonly videoEffect: VideoEffect;
  readonly onSelectVideoEffect: (effect: VideoEffect) => void;
  readonly previewModalVisible: boolean;
}

function CameraViewfinderImpl(props: CameraViewfinderProps) {
  const {
    mode,
    previewModalVisible,
    lastPhoto,
    isRecording,
    isBusy,
    onOpenPhotoPreview,
  } = props;
  const {
    zoom,
    exposureBias,
    faceEffect = "off",
    onSelectZoom,
    onStepZoom,
    onSelectExposureBias,
    onStepExposureBias,
    onSelectFaceEffect,
    onResetOptics,
  } = props;
  const { videoMuted, onToggleVideoMute, videoEffect, onSelectVideoEffect } =
    props;
  const {
    showFilterBar,
    availableFilters,
    activeFilterId,
    onSelectFilter,
    filterIntensity,
    onChangeFilterIntensity,
  } = props;
  const { shutterFlashAnim, toastMessage, toastAnim } = props;
  const { photoMode, active, frameStyle, handleLayout } = useViewfinderFrame(
    mode,
    previewModalVisible,
  );
  const locked = isBusy || isRecording;

  return (
    <Box
      className="flex-1 mx-[14px] z-[5] items-center justify-center"
      onLayout={handleLayout}
    >
      <Box
        className="rounded-[3px] overflow-hidden bg-obsidian-900 border border-[#74000e]/70"
        style={frameStyle}
      >
        <ViewfinderFeed {...props} photoMode={photoMode} active={active} />
        <OpticsControlBar
          zoom={zoom}
          exposureBias={exposureBias}
          faceEffect={faceEffect}
          showFaceControl={photoMode}
          disabled={isBusy}
          onSelectZoom={onSelectZoom}
          onStepZoom={onStepZoom}
          onSelectExposureBias={onSelectExposureBias}
          onStepExposureBias={onStepExposureBias}
          onSelectFaceEffect={onSelectFaceEffect}
          onResetOptics={onResetOptics}
        />
        {photoMode ? (
          <LastPhotoThumb
            lastPhoto={lastPhoto}
            isRecording={isRecording}
            onOpenPhotoPreview={onOpenPhotoPreview}
          />
        ) : (
          <VideoHud
            isRecording={isRecording}
            isBusy={isBusy}
            muted={videoMuted}
            onToggleMute={onToggleVideoMute}
            effect={videoEffect}
            onSelectEffect={onSelectVideoEffect}
            active={active}
          />
        )}
        {showFilterBar && photoMode && (
          <FilterSelectorBar
            filters={availableFilters}
            activeFilterId={activeFilterId}
            onSelectFilter={onSelectFilter}
            disabled={locked}
            intensity={filterIntensity}
            onChangeIntensity={onChangeFilterIntensity}
          />
        )}
        <ShutterBlinkOverlay shutterFlashAnim={shutterFlashAnim} />
        <DarkToastBanner
          toastMessage={toastMessage}
          toastAnim={toastAnim}
          elevated={showFilterBar && photoMode}
        />
      </Box>
    </Box>
  );
}

export const CameraViewfinder = React.memo(CameraViewfinderImpl);
