import {
  ImageFormat,
  Skia,
  type SkData,
  type SkImage,
  type SkRect,
  type SkSurface,
} from "@shopify/react-native-skia";
import { File, Paths } from "expo-file-system";

import { getFilterById } from "../../constants/filters";
import { PHOTO_QUALITY_CONFIG } from "../../constants/theme";
import type { PhotoQuality } from "../../types/camera";
import { resolveFilter } from "../../utils/filterSettings";
import { drawParanormalOverlay, drawPhotoFilter } from "../filterRenderer";
import { getGhostHandprintSkImage, readSkDataFromUri } from "./skiaDataLoader";

export interface ApplyDarkFilterOptions {
  readonly photoUri: string;
  readonly filterId: string;
  readonly intensity?: number;
  readonly showParanormalOverlay?: boolean;
  readonly flipHorizontal?: boolean;
  readonly photoQuality?: PhotoQuality;
}

export async function applyDarkFilterToPhoto({
  photoUri,
  filterId,
  intensity = 1,
  showParanormalOverlay = true,
  flipHorizontal = false,
  photoQuality = "high",
}: ApplyDarkFilterOptions): Promise<string> {
  if (!photoUri) throw new Error("No se recibió una foto para procesar.");
  if (filterId === "original" && !flipHorizontal) return photoUri;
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
    const [loadedData, handImg] = await Promise.all([
      readSkDataFromUri(photoUri),
      shouldOverlay ? getGhostHandprintSkImage() : Promise.resolve(null),
    ]);
    skData = loadedData;
    skImage = Skia.Image.MakeImageFromEncoded(skData);
    if (!skImage) throw new Error("No se pudo procesar el filtro de la foto.");
    const srcW = skImage.width();
    const srcH = skImage.height();
    const scale = Math.min(1, qualityCfg.maxDimension / Math.max(srcW, srcH));
    const outW = Math.max(1, Math.round(srcW * scale));
    const outH = Math.max(1, Math.round(srcH * scale));
    // Render filters on the GPU when available. Raster rendering is the fallback
    // for devices without an offscreen graphics context.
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
    drawPhotoFilter({
      canvas,
      skImage,
      srcRect,
      dstRect,
      outW,
      outH,
      filter,
      source: flipHorizontal
        ? { width: srcW, height: srcH, rotation: 0, mirrored: true }
        : null,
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
