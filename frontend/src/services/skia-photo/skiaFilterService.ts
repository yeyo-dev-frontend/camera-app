import {
  ImageFormat,
  Skia,
  type SkData,
  type SkImage,
  type SkPaint,
  type SkRect,
  type SkSurface,
} from "@shopify/react-native-skia";
import { File, Paths } from "expo-file-system";

import { getFilterById } from "../../constants/filters";
import { PHOTO_QUALITY_CONFIG } from "../../constants/theme";
import type { FaceEffectMode, PhotoQuality } from "../../types/camera";
import { resolveFilter } from "../../utils/filterSettings";
import {
  drawFaceHorrorEffect,
  type FaceHorrorTextures,
} from "../face-detection/faceHorrorRenderer";
import { createHorrorWarpShader } from "../face-detection/faceHorrorShader";
import { detectFaceInPhotoWithMlKit } from "../face-detection/mlKitFaceDetector";
import { drawParanormalOverlay, drawPhotoFilter } from "../filterRenderer";
import {
  getGhostHandprintSkImage,
  getHorrorFaceTextureSkImage,
  readSkDataFromUri,
} from "./skiaDataLoader";

export interface ApplyDarkFilterOptions {
  readonly photoUri: string;
  readonly filterId: string;
  readonly intensity?: number;
  readonly faceEffect?: FaceEffectMode;
  readonly showParanormalOverlay?: boolean;
  readonly flipHorizontal?: boolean;
  readonly photoQuality?: PhotoQuality;
}

export async function applyDarkFilterToPhoto({
  photoUri,
  filterId,
  intensity = 1,
  faceEffect = "off",
  showParanormalOverlay = true,
  flipHorizontal = false,
  photoQuality = "high",
}: ApplyDarkFilterOptions): Promise<string> {
  if (!photoUri) throw new Error("No se recibió una foto para procesar.");
  if (filterId === "original" && !flipHorizontal && faceEffect === "off")
    return photoUri;
  let skData: SkData | undefined;
  let skImage: SkImage | null | undefined;
  let surface: SkSurface | null | undefined;
  let srcRect: SkRect | undefined;
  let dstRect: SkRect | undefined;
  let rawSnapshot: SkImage | undefined;
  let rasterSnapshot: SkImage | undefined;
  try {
    const qualityCfg =
      PHOTO_QUALITY_CONFIG[photoQuality] || PHOTO_QUALITY_CONFIG.high;
    const filter = resolveFilter(getFilterById(filterId), intensity);
    const shouldOverlay = showParanormalOverlay && filterId !== "original";
    const [loadedData, handImg, faceTexture] = await Promise.all([
      readSkDataFromUri(photoUri),
      shouldOverlay ? getGhostHandprintSkImage() : Promise.resolve(null),
      faceEffect !== "off"
        ? getHorrorFaceTextureSkImage(faceEffect)
        : Promise.resolve(null),
    ]);
    skData = loadedData;
    skImage = Skia.Image.MakeImageFromEncoded(skData);
    if (!skImage) throw new Error("No se pudo procesar el filtro de la foto.");
    const srcW = skImage.width();
    const srcH = skImage.height();
    const scale = Math.min(1, qualityCfg.maxDimension / Math.max(srcW, srcH));
    const outW = Math.max(1, Math.round(srcW * scale));
    const outH = Math.max(1, Math.round(srcH * scale));
    // Prefer GPU offscreen rendering when available; fallback to CPU raster.
    try {
      surface = Skia.Surface.MakeOffscreen(outW, outH);
    } catch {
      // Some devices cannot initialize an offscreen GPU context.
    }
    surface ??= Skia.Surface.Make(outW, outH);
    if (!surface) throw new Error("No se pudo procesar el filtro de la foto.");
    const canvas = surface.getCanvas();
    srcRect = Skia.XYWHRect(0, 0, srcW, srcH);
    dstRect = Skia.XYWHRect(0, 0, outW, outH);
    const sourceGeo = flipHorizontal
      ? { width: srcW, height: srcH, rotation: 0, mirrored: true }
      : null;

    const detectedFace =
      faceEffect !== "off"
        ? detectFaceInPhotoWithMlKit(photoUri, flipHorizontal)
        : null;
    const faceTextures: FaceHorrorTextures | null =
      faceEffect !== "off" && faceTexture
        ? { [faceEffect]: faceTexture }
        : null;
    const activeSkImage = skImage;
    const activeDstRect = dstRect;

    drawPhotoFilter({
      canvas,
      skImage: activeSkImage,
      srcRect,
      dstRect: activeDstRect,
      outW,
      outH,
      filter,
      source: sourceGeo,
      renderBaseImage:
        detectedFace && faceEffect !== "off"
          ? (paint: SkPaint) => {
              const warpShader = createHorrorWarpShader(
                activeSkImage,
                srcW,
                srcH,
                outW,
                outH,
                sourceGeo,
                detectedFace,
                faceEffect,
                0.35,
              );
              if (!warpShader) return false;
              try {
                paint.setShader(warpShader);
                canvas.drawRect(activeDstRect, paint);
                return true;
              } finally {
                paint.setShader(null);
                warpShader.dispose();
              }
            }
          : undefined,
      onAfterBaseImage:
        detectedFace && faceEffect !== "off"
          ? () => {
              drawFaceHorrorEffect(
                canvas,
                detectedFace,
                faceEffect,
                outW,
                outH,
                {
                  phase: 0.35,
                  textures: faceTextures,
                },
              );
            }
          : undefined,
    });
    if (shouldOverlay && handImg)
      drawParanormalOverlay(canvas, handImg, outW, outH);
    surface.flush(true);
    rawSnapshot = surface.makeImageSnapshot();
    rasterSnapshot = rawSnapshot.makeNonTextureImage() ?? rawSnapshot;
    const encoded = rasterSnapshot.encodeToBytes(
      ImageFormat.JPEG,
      qualityCfg.jpegQuality,
    );
    if (!encoded?.length)
      throw new Error("No se pudo procesar el filtro de la foto.");
    const outFile = new File(
      Paths.cache,
      `dark_${filter.id}_${Date.now()}.jpg`,
    );
    outFile.create({ intermediates: true, overwrite: true });
    await outFile.write(encoded);
    return outFile.uri;
  } finally {
    if (rasterSnapshot && rasterSnapshot !== rawSnapshot)
      rasterSnapshot.dispose();
    [rawSnapshot, dstRect, srcRect, surface, skImage, skData].forEach((r) =>
      (r as { dispose?: () => void } | null | undefined)?.dispose?.(),
    );
  }
}
