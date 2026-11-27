import { Platform } from "react-native";
import type { CameraOutput } from "react-native-vision-camera";

import type { CameraFacing } from "../../types/camera";
import {
  normalizeMlKitFace,
  type DetectedFaceLandmarks,
  type MlKitFaceLike,
} from "./faceDetectorWorklet";

interface VisionCameraFaceDetectorModule {
  createFaceDetectorOutput: (options: {
    performanceMode?: "fast" | "accurate";
    runLandmarks?: boolean;
    runContours?: boolean;
    runClassifications?: boolean;
    minFaceSize?: number;
    trackingEnabled?: boolean;
    cameraFacing?: CameraFacing;
    autoMode?: boolean;
    outputResolution?: "preview" | "full";
    onFacesDetected: (faces: MlKitFaceLike[]) => void;
    onError: (error: Error) => void;
  }) => CameraOutput;
  createImageFaceDetector: (options: {
    performanceMode?: "fast" | "accurate";
    runLandmarks?: boolean;
    runContours?: boolean;
    runClassifications?: boolean;
    minFaceSize?: number;
  }) => {
    detectFaces: (image: string | { uri: string }) => MlKitFaceLike[];
    dispose?: () => void;
  };
}

let cachedModule: VisionCameraFaceDetectorModule | null | undefined;
let cachedImageDetector: ReturnType<
  VisionCameraFaceDetectorModule["createImageFaceDetector"]
> | null = null;

function hasNativeMlKitFactory(): boolean {
  try {
    const nitro = require("react-native-nitro-modules") as {
      NitroModules?: {
        hasHybridObject?: (name: string) => boolean;
      };
    };
    const proxy = nitro?.NitroModules;
    if (typeof proxy?.hasHybridObject !== "function") return false;
    return (
      proxy.hasHybridObject("FaceDetectorFactory") &&
      proxy.hasHybridObject("ImageFaceDetectorFactory")
    );
  } catch {
    return false;
  }
}

function loadMlKitModule(): VisionCameraFaceDetectorModule | null {
  if (cachedModule !== undefined) return cachedModule;
  if (Platform.OS === "web" || !hasNativeMlKitFactory()) {
    cachedModule = null;
    return null;
  }
  try {
    // Only require once Nitro confirms FaceDetectorFactory is registered in
    // this native binary; otherwise Metro's guarded require triggers a RedBox.
    const mod =
      require("react-native-vision-camera-face-detector") as VisionCameraFaceDetectorModule;
    if (
      typeof mod?.createFaceDetectorOutput === "function" &&
      typeof mod?.createImageFaceDetector === "function"
    ) {
      cachedModule = mod;
      return cachedModule;
    }
  } catch {
    // Native ML Kit binary is not compiled into this build yet.
  }
  cachedModule = null;
  return null;
}

export function isMlKitFaceDetectorAvailable(): boolean {
  return loadMlKitModule() !== null;
}

export interface CreateLiveMlKitOutputOptions {
  readonly facing: CameraFacing;
  readonly mirrorFront: boolean;
  readonly getMirrorFront?: () => boolean;
  readonly shouldIgnore?: () => boolean;
  readonly onFaceDetected: (
    face: DetectedFaceLandmarks | null,
    timestamp: number,
  ) => void;
  readonly onError?: (error: Error) => void;
}

function selectPrimaryFace(
  faces: readonly MlKitFaceLike[],
): MlKitFaceLike | null {
  if (!faces?.length) return null;
  let best = faces[0];
  let bestArea = best.bounds.width * best.bounds.height;
  for (let i = 1; i < faces.length; i++) {
    const area = faces[i].bounds.width * faces[i].bounds.height;
    if (area > bestArea) {
      best = faces[i];
      bestArea = area;
    }
  }
  return best;
}

export function createLiveMlKitFaceOutput({
  facing,
  mirrorFront,
  getMirrorFront,
  shouldIgnore,
  onFaceDetected,
  onError,
}: CreateLiveMlKitOutputOptions): CameraOutput | null {
  const mod = loadMlKitModule();
  if (!mod) return null;

  try {
    return mod.createFaceDetectorOutput({
      performanceMode: "fast",
      runLandmarks: true,
      runContours: true,
      runClassifications: true,
      minFaceSize: 0.1,
      trackingEnabled: false,
      cameraFacing: facing,
      autoMode: false,
      outputResolution: "preview",
      onFacesDetected(faces) {
        if (shouldIgnore?.()) return;
        const primary = selectPrimaryFace(faces);
        if (!primary) {
          onFaceDetected(null, 0);
          return;
        }
        // On Android, CameraX ImageAnalysis delivers upright unmirrored pixels,
        // while our Skia preview mirrors the front camera when mirrorFront is on.
        const effectiveMirror = getMirrorFront ? getMirrorFront() : mirrorFront;
        const mirrorX =
          Platform.OS === "android" && facing === "front" && effectiveMirror;
        const normalized = normalizeMlKitFace(primary, { mirrorX });
        onFaceDetected(normalized, normalized ? Date.now() : 0);
      },
      onError(error) {
        if (shouldIgnore?.()) return;
        onError?.(error);
      },
    });
  } catch (error) {
    onError?.(error instanceof Error ? error : new Error(String(error)));
    return null;
  }
}

export function detectFaceInPhotoWithMlKit(
  photoUri: string,
  flipHorizontal: boolean = false,
): DetectedFaceLandmarks | null {
  const mod = loadMlKitModule();
  if (!mod || !photoUri) return null;

  try {
    // Use "fast" mode for still photos as well: ML Kit contour extraction runs
    // ~15-30x faster without stalling the JS thread on mid-range Android CPUs.
    cachedImageDetector ??= mod.createImageFaceDetector({
      performanceMode: "fast",
      runLandmarks: true,
      runContours: true,
      runClassifications: true,
      minFaceSize: 0.06,
    });
    const faces = cachedImageDetector.detectFaces(photoUri);
    const primary = selectPrimaryFace(faces);
    if (!primary) return null;
    return normalizeMlKitFace(primary, { mirrorX: flipHorizontal });
  } catch (error) {
    console.warn("ML Kit image face detector:", error);
    return null;
  }
}
