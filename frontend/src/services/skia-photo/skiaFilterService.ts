import {
  Skia,
  type SkData,
  type SkImage,
  type SkPaint,
  type SkRect,
  type SkSurface,
} from "@shopify/react-native-skia";

import { getFilterById } from "../../constants/filters";
import { PHOTO_QUALITY_CONFIG } from "../../constants/theme";
import type { PhotoQuality } from "../../types/camera";
import type {
  DetectedFaceLandmarks,
  FaceEffectMode,
  FaceHorrorTextures,
} from "../../types/faceDetection";
import { resolveFilter } from "../../utils/filterSettings";
import { drawFaceHorrorEffect } from "../face-detection/faceHorrorRenderer";
import { drawHorrorWarpedBaseImage } from "../face-detection/faceHorrorShader";
import { drawParanormalOverlay, drawPhotoFilter } from "../filterRenderer";
import {
  getGhostHandprintSkImage,
  getHorrorFaceTextureSkImage,
  readSkDataFromUri,
} from "./skiaDataLoader";
import {
  createBestEffortSurface,
  encodeSurfaceToTempJpeg,
} from "./skiaSurfaceEncoder";
import { detectFaceViaUprightProxy } from "./uprightFaceProxy";

export interface ApplyDarkFilterOptions {
  readonly photoUri: string;
  readonly filterId: string;
  readonly intensity?: number;
  readonly faceEffect?: FaceEffectMode;
  readonly fallbackFace?: DetectedFaceLandmarks | null;
  readonly showParanormalOverlay?: boolean;
  readonly flipHorizontal?: boolean;
  readonly photoQuality?: PhotoQuality;
}

export interface ProcessedPhotoResult {
  readonly uri: string;
  readonly faceEffectApplied: boolean;
}

export async function applyDarkFilterToPhoto({
  photoUri,
  filterId,
  intensity = 1,
  faceEffect = "off",
  fallbackFace = null,
  showParanormalOverlay = true,
  flipHorizontal = false,
  photoQuality = "high",
}: ApplyDarkFilterOptions): Promise<ProcessedPhotoResult> {
  if (!photoUri) throw new Error("No se recibió una foto para procesar.");
  if (filterId === "original" && !flipHorizontal && faceEffect === "off") {
    return { uri: photoUri, faceEffectApplied: false };
  }

  let skData: SkData | undefined;
  let skImage: SkImage | null | undefined;
  let surface: SkSurface | null | undefined;
  let srcRect: SkRect | undefined;
  let dstRect: SkRect | undefined;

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

    const sourceGeo = flipHorizontal
      ? { width: srcW, height: srcH, rotation: 0, mirrored: true }
      : null;

    const detectedFace =
      faceEffect !== "off"
        ? ((await detectFaceViaUprightProxy(
            skImage,
            srcW,
            srcH,
            flipHorizontal,
          )) ?? fallbackFace)
        : null;
    if (!detectedFace && filterId === "original" && !flipHorizontal) {
      return { uri: photoUri, faceEffectApplied: false };
    }
    // Face detection only needs its compact proxy. Allocate the full output
    // surface afterwards to reduce peak native memory on modest devices.
    surface = createBestEffortSurface(outW, outH);
    const canvas = surface.getCanvas();
    srcRect = Skia.XYWHRect(0, 0, srcW, srcH);
    dstRect = Skia.XYWHRect(0, 0, outW, outH);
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
          ? (paint: SkPaint) =>
              drawHorrorWarpedBaseImage(
                canvas,
                paint,
                activeDstRect,
                activeSkImage,
                srcW,
                srcH,
                outW,
                outH,
                sourceGeo,
                detectedFace,
                faceEffect,
                0.35,
              )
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
                { phase: 0.35, textures: faceTextures },
              );
            }
          : undefined,
    });

    if (shouldOverlay && handImg) {
      drawParanormalOverlay(canvas, handImg, outW, outH);
    }

    return {
      uri: await encodeSurfaceToTempJpeg(
        surface,
        filter.id,
        qualityCfg.jpegQuality,
      ),
      faceEffectApplied: detectedFace !== null && faceEffect !== "off",
    };
  } finally {
    [dstRect, srcRect, surface, skImage, skData].forEach((r) =>
      (r as { dispose?: () => void } | null | undefined)?.dispose?.(),
    );
  }
}

let photoPipelineWarm: Promise<void> | null = null;

/**
 * The first filtered photo used to pay for loading the overlay textures and
 * initialising the offscreen GPU context (~1.4 s vs ~0.5 s afterwards on the
 * reference device). Doing that once while the viewfinder is idle moves the
 * cost out of the shutter path. Safe to call repeatedly.
 */
export function warmUpPhotoPipeline(
  faceEffect: FaceEffectMode = "off",
): Promise<void> {
  const textures =
    faceEffect !== "off"
      ? getHorrorFaceTextureSkImage(faceEffect).then(() => undefined)
      : Promise.resolve();
  photoPipelineWarm ??= (async () => {
    await getGhostHandprintSkImage();
    let surface: SkSurface | null = null;
    try {
      surface = createBestEffortSurface(16, 16);
      surface.getCanvas().clear(Skia.Color("black"));
      surface.flush(true);
    } finally {
      surface?.dispose();
    }
  })().catch(() => {
    photoPipelineWarm = null;
  });
  return Promise.all([photoPipelineWarm, textures.catch(() => {})]).then(
    () => undefined,
  );
}
