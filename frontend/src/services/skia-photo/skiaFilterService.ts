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
import type {
  CapturedEntityMetadata,
  ParanormalEntityPlacement,
} from "../../types/paranormalEntity";
import { resolveFilter } from "../../utils/filterSettings";
import { drawFaceHorrorEffect } from "../face-detection/faceHorrorRenderer";
import { drawHorrorWarpedBaseImage } from "../face-detection/faceHorrorShader";
import { drawPhotoFilter } from "../filterRenderer";
import { drawParanormalEntity } from "../paranormal-entities/drawParanormalEntity";
import { getParanormalEntitySkImage } from "../paranormal-entities/entityAssetLoader";
import { pickParanormalEntityPlacement } from "../paranormal-entities/entityPlacementEngine";
import { analyzeSceneLuminance } from "../paranormal-entities/sceneLuminanceAnalyzer";
import {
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
  /** A face already known to match this photo: skips the still detection. */
  readonly knownFace?: DetectedFaceLandmarks | null;
  readonly showParanormalOverlay?: boolean;
  readonly flipHorizontal?: boolean;
  readonly photoQuality?: PhotoQuality;
  readonly entitySeed?: number;
}

export interface ProcessedPhotoResult {
  readonly uri: string;
  readonly faceEffectApplied: boolean;
  readonly entityMetadata?: CapturedEntityMetadata | null;
}

function deriveCaptureSeed(
  photoUri: string,
  width: number,
  height: number,
  brightness: number,
): number {
  const uriHash = Array.from(photoUri).reduce(
    (acc, ch) => Math.imul(acc ^ ch.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  );
  const timeSalt = Date.now() & 0xfffffff;
  const geomSalt =
    (width * 31 + height * 17 + Math.round(brightness * 997)) >>> 0;
  return (uriHash ^ timeSalt ^ geomSalt) >>> 0;
}

export async function applyDarkFilterToPhoto({
  photoUri,
  filterId,
  intensity = 1,
  faceEffect = "off",
  fallbackFace = null,
  knownFace = null,
  showParanormalOverlay = true,
  flipHorizontal = false,
  photoQuality = "high",
  entitySeed,
}: ApplyDarkFilterOptions): Promise<ProcessedPhotoResult> {
  if (!photoUri) throw new Error("No se recibió una foto para procesar.");
  const shouldPlaceEntity = Boolean(showParanormalOverlay);
  if (
    filterId === "original" &&
    !flipHorizontal &&
    faceEffect === "off" &&
    !shouldPlaceEntity
  ) {
    return { uri: photoUri, faceEffectApplied: false, entityMetadata: null };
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
    const [loadedData, faceTexture] = await Promise.all([
      readSkDataFromUri(photoUri),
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

    const needsFace = faceEffect !== "off" || shouldPlaceEntity;
    const detectedFace = !needsFace
      ? null
      : (knownFace ??
        (await detectFaceViaUprightProxy(
          skImage,
          srcW,
          srcH,
          flipHorizontal,
        )) ??
        fallbackFace);

    let entityPlacement: ParanormalEntityPlacement | null = null;
    let entityImage: SkImage | null = null;
    if (shouldPlaceEntity) {
      const luminance = analyzeSceneLuminance(skImage, flipHorizontal);
      const seed =
        entitySeed ??
        deriveCaptureSeed(photoUri, srcW, srcH, luminance.overallBrightness);
      entityPlacement = pickParanormalEntityPlacement({
        width: outW,
        height: outH,
        face: detectedFace,
        luminance,
        seed,
        filterId: filter.id,
      });
      entityImage = await getParanormalEntitySkImage(entityPlacement.entityId);
    }

    const hasFaceEffect = detectedFace !== null && faceEffect !== "off";
    const hasEntity = entityPlacement !== null && entityImage !== null;
    if (
      !hasFaceEffect &&
      !hasEntity &&
      filterId === "original" &&
      !flipHorizontal
    ) {
      return { uri: photoUri, faceEffectApplied: false, entityMetadata: null };
    }

    // Face detection & 16x16 luminance scan only use tiny proxies. Allocate the
    // full output surface afterwards to keep peak native memory low.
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
    const activePlacement = entityPlacement;
    const activeEntityImg = entityImage;

    let entityApplied = false;
    drawPhotoFilter({
      canvas,
      skImage: activeSkImage,
      srcRect,
      dstRect: activeDstRect,
      outW,
      outH,
      filter,
      source: sourceGeo,
      renderBaseImage: hasFaceEffect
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
        hasFaceEffect || hasEntity
          ? () => {
              if (hasFaceEffect) {
                drawFaceHorrorEffect(
                  canvas,
                  detectedFace,
                  faceEffect,
                  outW,
                  outH,
                  { phase: 0.35, textures: faceTextures },
                );
              }
              if (activePlacement && activeEntityImg) {
                try {
                  drawParanormalEntity(
                    canvas,
                    activeEntityImg,
                    activePlacement,
                  );
                  entityApplied = true;
                } catch (entityError) {
                  console.warn("Paranormal entity draw:", entityError);
                }
              }
            }
          : undefined,
    });

    const entityMetadata: CapturedEntityMetadata | null =
      entityApplied && activePlacement
        ? {
            entityId: activePlacement.entityId,
            shotFraming: activePlacement.shotFraming,
            side: activePlacement.side,
          }
        : null;

    return {
      uri: await encodeSurfaceToTempJpeg(
        surface,
        filter.id,
        qualityCfg.jpegQuality,
      ),
      faceEffectApplied: hasFaceEffect,
      entityMetadata,
    };
  } finally {
    [dstRect, srcRect, surface, skImage, skData].forEach((r) =>
      (r as { dispose?: () => void } | null | undefined)?.dispose?.(),
    );
  }
}

let photoPipelineWarm: Promise<void> | null = null;

/**
 * The first filtered photo used to pay for loading textures and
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
