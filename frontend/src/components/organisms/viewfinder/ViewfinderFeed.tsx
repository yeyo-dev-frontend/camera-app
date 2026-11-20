import React, { type RefObject } from "react";

import { useTapToFocus } from "../../../hooks/camera-focus/useTapToFocus";
import type {
  CameraControllerHandle,
  CameraFacing,
  FlashMode,
  VideoEffect,
} from "../../../types/camera";
import type { ResolvedFilter } from "../../../types/filters";
import { PressArea } from "../../atoms";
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
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: boolean | number;
  readonly mirrorFront: boolean;
  readonly activeFilter: ResolvedFilter;
  readonly showParanormalOverlay: boolean;
  readonly showGuides: boolean;
  readonly videoMuted: boolean;
  readonly videoEffect: VideoEffect;
  readonly onReadyChange: (ready: boolean) => void;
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
    mirrorFront,
  } = props;
  const exposureBias =
    typeof props.exposureBias === "number" ? props.exposureBias : 0;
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
          enableTorch={enableTorch}
          activeFilter={activeFilter}
          showParanormalOverlay={showParanormalOverlay}
          isActive={active}
        />
      ) : (
        active && (
          <VideoCamera
            key={facing}
            {...shared}
            muted={videoMuted}
            enableTorch={videoTorch}
          />
        )
      )}
      {!photoMode && <VideoOverlay effect={videoEffect} />}
      <ViewfinderHud showGuides={showGuides} />
      {active && !props.isBusy && props.cameraReady && (
        <PressArea
          className="absolute inset-0"
          onPress={handleTapToFocus}
          onLayout={handleFocusLayout}
          accessibilityRole="button"
          accessibilityLabel="Enfocar cámara"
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
