import { useImperativeHandle, type RefObject } from "react";
import type {
  CameraPhotoOutput,
  FocusOptions,
} from "react-native-vision-camera";
import type { Synchronizable } from "react-native-worklets";

import type {
  CameraControllerHandle,
  CameraFacing,
  FlashMode,
  FocusViewPoint,
} from "../../types/camera";
import { resolveLiveFaceAgeMs } from "../../utils/liveFaceAge";
import { useNativeHardwareSync } from "../camera-hardware/useNativeHardwareSync";
import type { NativeSessionHandle } from "./useAndroidCameraSession";
import type { MlKitLiveFaceSnapshot } from "./useLiveMlKitFaceOutput";

const LIVE_FACE_FALLBACK_MAX_AGE_MS = 750;

export interface UseNativeCameraControlParams {
  readonly cameraRef: RefObject<CameraControllerHandle | null>;
  readonly session: RefObject<NativeSessionHandle | null>;
  readonly ready: RefObject<boolean>;
  readonly started: boolean;
  readonly isActive: boolean;
  readonly error: string;
  readonly hasFlash: boolean;
  readonly hasTorch: boolean;
  readonly flash: FlashMode;
  readonly enableTorch: boolean;
  readonly zoom: number;
  readonly exposureBias: number;
  readonly facing: CameraFacing;
  readonly mirrorFront: boolean;
  readonly photoOutput: CameraPhotoOutput;
  readonly mlKitFaceSync?: Synchronizable<MlKitLiveFaceSnapshot>;
}

export function useNativeCameraControl({
  cameraRef,
  session,
  ready,
  started,
  isActive,
  error,
  hasFlash,
  hasTorch,
  flash,
  enableTorch,
  zoom,
  exposureBias,
  facing,
  mirrorFront,
  photoOutput,
  mlKitFaceSync,
}: UseNativeCameraControlParams): void {
  useNativeHardwareSync({
    holderRef: session,
    started,
    isActive,
    hasError: Boolean(error),
    hasTorch,
    enableTorch,
    skipInitialTorchOff: true,
    zoom,
    exposureBias,
  });

  useImperativeHandle(
    cameraRef,
    () => ({
      async takePictureAsync(options) {
        const isReady = ready.current || Boolean(session.current?.controller);
        if (!isReady || !isActive) {
          throw new Error("La cámara todavía no está lista.");
        }
        ready.current = true;
        const liveSnapshot = mlKitFaceSync?.getBlocking();
        const liveFaceAgeMs = liveSnapshot?.face
          ? resolveLiveFaceAgeMs(
              liveSnapshot.updatedAt,
              options?.requestedAt,
              Date.now(),
            )
          : Number.POSITIVE_INFINITY;
        const liveFace =
          liveSnapshot?.face && liveFaceAgeMs < LIVE_FACE_FALLBACK_MAX_AGE_MS
            ? liveSnapshot.face
            : null;
        const photo = await photoOutput.capturePhotoToFile(
          { flashMode: hasFlash ? flash : "off" },
          {},
        );
        const uri = photo.filePath.startsWith("file://")
          ? photo.filePath
          : `file://${photo.filePath}`;
        return {
          uri,
          flipHorizontal: facing === "front" && !mirrorFront,
          liveFace,
          liveFaceAgeMs: liveFace ? liveFaceAgeMs : undefined,
        };
      },
      async focusAtPoint(viewPoint: FocusViewPoint) {
        const isReady = ready.current || Boolean(session.current?.controller);
        if (!isReady || !isActive || !session.current?.focusTo) {
          return false;
        }
        const opts: FocusOptions = {
          responsiveness: "snappy",
          adaptiveness: "continuous",
          autoResetAfter: 5,
        };
        const point =
          facing === "front" && !mirrorFront
            ? { ...viewPoint, x: viewPoint.width - viewPoint.x }
            : viewPoint;
        await session.current.focusTo(point, opts);
        return true;
      },
    }),
    [
      ready,
      session,
      photoOutput,
      mlKitFaceSync,
      flash,
      hasFlash,
      facing,
      mirrorFront,
      isActive,
    ],
  );
}
