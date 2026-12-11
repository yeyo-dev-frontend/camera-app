import { StatusBar } from "expo-status-bar";
import React, { type RefObject } from "react";
import { SafeAreaView } from "react-native-safe-area-context";

import type {
  CameraControllerActions,
  CameraControllerAnimations,
  CameraControllerHandle,
  CameraControllerState,
} from "../../../types/camera";
import { Box } from "../../atoms";
import { CaptureProgress } from "../../molecules/viewfinder-status/CaptureProgress";
import { HorrorBackdrop } from "../../organisms/backdrop/HorrorBackdrop";
import { BottomCameraControls } from "../../organisms/bottom-controls/BottomCameraControls";
import { DarkSettingsModal } from "../../organisms/modals/DarkSettingsModal";
import { PhotoPreviewModal } from "../../organisms/modals/PhotoPreviewModal";
import { TopControlBar } from "../../organisms/top-bar/TopControlBar";
import { CameraViewfinder } from "../../organisms/viewfinder/CameraViewfinder";

export interface DarkCameraTemplateProps {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly state: CameraControllerState;
  readonly animations: CameraControllerAnimations;
  readonly actions: CameraControllerActions;
}

function DarkCameraTemplateImpl({
  cameraRef,
  state,
  animations,
  actions,
}: DarkCameraTemplateProps) {
  return (
    <Box className="flex-1 bg-obsidian-950">
      <StatusBar style="light" />
      <HorrorBackdrop showSigils />
      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        <TopControlBar
          onOpenSettings={actions.openSettings}
          onFlipCamera={actions.toggleCameraFacing}
          isBusy={state.isBusy}
          isRecording={state.isRecording}
        />
        <CameraViewfinder
          cameraReady={state.cameraReady}
          cameraRef={cameraRef}
          facing={state.facing}
          mode={state.mode}
          photoQuality={state.photoQuality}
          videoQuality={state.videoQuality}
          flash={state.flash}
          enableTorch={state.enableTorch}
          zoom={state.zoom}
          exposureBias={state.exposureBias}
          faceEffect={state.faceEffect}
          onSelectZoom={actions.setZoom}
          onStepZoom={actions.stepZoom}
          onSelectExposureBias={actions.setExposureBias}
          onStepExposureBias={actions.stepExposureBias}
          onSelectFaceEffect={actions.setFaceEffect}
          onResetOptics={actions.resetOptics}
          mirrorFront={state.mirrorFront}
          activeFilter={state.activeFilter}
          activeFilterId={state.activeFilterId}
          availableFilters={state.availableFilters}
          filterIntensity={state.filterIntensity}
          onChangeFilterIntensity={actions.changeFilterIntensity}
          showFilterBar={state.showFilterBar}
          onSelectFilter={actions.selectFilter}
          showParanormalOverlay={state.showParanormalOverlay}
          showGuides={state.showGuides}
          lastPhoto={state.lastPhoto}
          onOpenPhotoPreview={actions.openPhotoPreview}
          isRecording={state.isRecording}
          isBusy={state.isBusy}
          shutterFlashAnim={animations.shutterFlashAnim}
          toastMessage={state.toastMessage}
          toastAnim={animations.toastAnim}
          onReadyChange={actions.onCameraReadyChange}
          videoMuted={state.videoMuted}
          onToggleVideoMute={actions.toggleVideoMute}
          videoEffect={state.videoEffect}
          onSelectVideoEffect={actions.selectVideoEffect}
          previewModalVisible={state.previewModalVisible}
        />
        <BottomCameraControls
          mode={state.mode}
          onSelectMode={actions.selectMode}
          isBusy={state.isBusy}
          cameraReady={state.cameraReady}
          isRecording={state.isRecording}
          onTakePicture={actions.takePicture}
          onToggleVideo={actions.toggleVideoRecording}
          recordPulseAnim={animations.recordPulseAnim}
        />
        <CaptureProgress phase={state.capturePhase} />
      </SafeAreaView>
      <DarkSettingsModal
        visible={state.settingsVisible}
        onClose={actions.closeSettings}
        flash={state.flash}
        setFlash={actions.setFlash}
        enableTorch={state.enableTorch}
        setEnableTorch={actions.setEnableTorch}
        timerSeconds={state.timerSeconds}
        setTimerSeconds={actions.setTimerSeconds}
        photoQuality={state.photoQuality}
        setPhotoQuality={actions.setPhotoQuality}
        videoQuality={state.videoQuality}
        setVideoQuality={actions.setVideoQuality}
        filterCollection={state.filterCollection}
        onSelectFilterCollection={actions.selectFilterCollection}
        showFilterBar={state.showFilterBar}
        setShowFilterBar={actions.setShowFilterBar}
        showParanormalOverlay={state.showParanormalOverlay}
        setShowParanormalOverlay={actions.setShowParanormalOverlay}
        showGuides={state.showGuides}
        setShowGuides={actions.setShowGuides}
        mirrorFront={state.mirrorFront}
        setMirrorFront={actions.setMirrorFront}
        activeProfileId={state.activeProfileId}
        sceneProfiles={state.sceneProfiles}
        onApplySceneProfile={actions.applySceneProfile}
      />
      <PhotoPreviewModal
        photoUri={state.lastPhoto?.uri}
        filterId={state.lastPhoto?.filterId}
        filterName={state.lastPhoto?.filterName}
        intensity={state.lastPhoto?.intensity}
        showParanormalOverlay={state.lastPhoto?.showParanormalOverlay}
        entityId={state.lastPhoto?.entity?.entityId}
        entitySide={state.lastPhoto?.entity?.side}
        shotFraming={state.lastPhoto?.entity?.shotFraming}
        faceEffect={state.lastPhoto?.faceEffect}
        visible={state.previewModalVisible}
        onClose={actions.closePhotoPreview}
      />
    </Box>
  );
}
export const DarkCameraTemplate = React.memo(DarkCameraTemplateImpl);
