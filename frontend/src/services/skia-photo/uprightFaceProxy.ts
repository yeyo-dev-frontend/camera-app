import {
  FilterMode,
  ImageFormat,
  MipmapMode,
  Skia,
  type SkImage,
  type SkPaint,
  type SkRect,
  type SkSurface,
} from "@shopify/react-native-skia";
import { File, Paths } from "expo-file-system";

import type { DetectedFaceLandmarks } from "../../types/faceDetection";
import { detectFaceInPhotoWithMlKit } from "../face-detection/mlKitFaceDetector";
import { deleteTempFileQuietly } from "./skiaDataLoader";

const MLKIT_PROXY_MAX_DIM = 640;

/**
 * Runs ML Kit on a compact upright 640px Skia proxy so EXIF orientation matches
 * skImage 1:1 and still-photo contour detection completes quickly on Android.
 */
export async function detectFaceViaUprightProxy(
  skImage: SkImage,
  srcW: number,
  srcH: number,
  flipHorizontal: boolean,
): Promise<DetectedFaceLandmarks | null> {
  const proxyScale = Math.min(1, MLKIT_PROXY_MAX_DIM / Math.max(srcW, srcH));
  const proxyW = Math.max(1, Math.round(srcW * proxyScale));
  const proxyH = Math.max(1, Math.round(srcH * proxyScale));
  let proxySurface: SkSurface | null = null;
  let proxySrc: SkRect | null = null;
  let proxyDst: SkRect | null = null;
  let proxyPaint: SkPaint | null = null;
  let proxySnap: SkImage | null = null;
  let proxyUri: string | null = null;
  try {
    proxySurface = Skia.Surface.Make(proxyW, proxyH);
    if (!proxySurface) return null;
    proxySrc = Skia.XYWHRect(0, 0, srcW, srcH);
    proxyDst = Skia.XYWHRect(0, 0, proxyW, proxyH);
    proxyPaint = Skia.Paint();
    proxySurface
      .getCanvas()
      .drawImageRectOptions(
        skImage,
        proxySrc,
        proxyDst,
        FilterMode.Linear,
        MipmapMode.None,
        proxyPaint,
      );
    proxySnap = proxySurface.makeImageSnapshot();
    const bytes = proxySnap.encodeToBytes(ImageFormat.JPEG, 88);
    if (!bytes?.length) return null;
    const proxyFile = new File(Paths.cache, `mlkit_proxy_${Date.now()}.jpg`);
    proxyFile.create({ intermediates: true, overwrite: true });
    await proxyFile.write(bytes);
    proxyUri = proxyFile.uri;
    return detectFaceInPhotoWithMlKit(proxyUri, flipHorizontal);
  } catch (error) {
    console.warn("ML Kit upright proxy detection:", error);
    return null;
  } finally {
    deleteTempFileQuietly(proxyUri);
    [proxySnap, proxyPaint, proxyDst, proxySrc, proxySurface].forEach((r) =>
      (r as { dispose?: () => void } | null | undefined)?.dispose?.(),
    );
  }
}
