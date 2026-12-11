import type { VideoQuality } from "../../../services/video/videoCapturePolicy";
import React, { useCallback, type RefObject } from "react";
import { StyleSheet, View, type GestureResponderEvent } from "react-native";

import { usePinchToZoom } from "../../../hooks/camera-focus/usePinchToZoom";
import { useTapToFocus } from "../../../hooks/camera-focus/useTapToFocus";
import type {
  CameraControllerHandle,
  CameraFacing,
  FaceEffectMode,
  FlashMode,
  PhotoQuality,
  VideoEffect,
} from "../../../types/camera";
import type { ResolvedFilter } from "../../../types/filters";
import { FocusReticleIndicator } from "../../molecules/hud-guides/FocusReticleIndicator";
import { VideoOverlay } from "../video-hud/VideoOverlay";
import { FilterCamera } from "./FilterCamera";
import { VideoCamera } from "./VideoCamera";
import { ViewfinderHud } from "./ViewfinderHud";

export interface ViewfinderFeedProps {
  readonly photoMode: boolean;
  readonly active: boolean;
  readonly cameraReady: boolean;
  readonly isBusy: boolean;
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly facing: CameraFacing;
  readonly flash: FlashMode;
  readonly photoQuality: PhotoQuality;
  readonly videoQuality: VideoQuality;
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly faceEffect?: FaceEffectMode;
  readonly mirrorFront: boolean;
  readonly activeFilter: ResolvedFilter;
  readonly showParanormalOverlay: boolean;
  readonly showGuides: boolean;
  readonly videoMuted: boolean;
  readonly videoEffect: VideoEffect;
  readonly onReadyChange: (ready: boolean) => void;
  readonly onSelectZoom: (value: number) => void;
}

function ViewfinderFeedImpl(props: ViewfinderFeedProps) {
  const {
    photoMode,
    active,
    cameraRef,
    facing,
    flash,
    enableTorch,
    zoom,
    exposureBias,
    faceEffect = "off",
    mirrorFront,
  } = props;
  const {
    activeFilter,
    showParanormalOverlay,
    showGuides,
    videoMuted,
    videoEffect,
    onReadyChange,
  } = props;
  const {
    focusPoint,
    scaleAnim,
    opacityAnim,
    dripAnim,
    handleTapToFocus,
    handleFocusLayout,
  } = useTapToFocus(
    cameraRef,
    active && !props.isBusy && props.cameraReady,
    `${facing}:${photoMode}:${mirrorFront}`,
  );
  const tapToFocus = useCallback(
    (event: GestureResponderEvent) => {
      handleTapToFocus(event).catch(() => {});
    },
    [handleTapToFocus],
  );
  const gestureHandlers = usePinchToZoom({
    zoom,
    enabled: active && !props.isBusy && props.cameraReady,
    onZoom: props.onSelectZoom,
    onTap: tapToFocus,
  });
  const videoTorch =
    facing === "back" && (enableTorch || videoEffect === "night");
  const shared = {
    cameraRef,
    facing,
    flash,
    zoom,
    exposureBias,
    mirrorFront,
    onReadyChange,
  };

  return (
    <>
      {photoMode ? (
        <FilterCamera
          key={facing}
          {...shared}
          photoQuality={props.photoQuality}
          enableTorch={enableTorch}
          faceEffect={faceEffect}
          activeFilter={activeFilter}
          showParanormalOverlay={showParanormalOverlay}
          isActive={active}
          isBusy={props.isBusy}
        />
      ) : (
        active && (
          <VideoCamera
            key={`${facing}:${props.videoQuality}`}
            {...shared}
            quality={props.videoQuality}
            muted={videoMuted}
            enableTorch={videoTorch}
          />
        )
      )}
      {!photoMode && <VideoOverlay effect={videoEffect} />}
      <ViewfinderHud showGuides={showGuides} />
      {active && !props.isBusy && props.cameraReady && (
        <View
          style={StyleSheet.absoluteFill}
          onLayout={handleFocusLayout}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Enfocar cámara. Pellizca con dos dedos para acercar o alejar"
          {...gestureHandlers}
        />
      )}
      <FocusReticleIndicator
        focusPoint={focusPoint}
        scaleAnim={scaleAnim}
        opacityAnim={opacityAnim}
        dripAnim={dripAnim}
      />
    </>
  );
}

export const ViewfinderFeed = React.memo(ViewfinderFeedImpl);
