import {
  ImageFormat,
  Skia,
  type SkImage,
  type SkSurface,
} from "@shopify/react-native-skia";
import { writeTempJpeg } from "./tempJpegFile";

export function createBestEffortSurface(outW: number, outH: number): SkSurface {
  let surface: SkSurface | null | undefined;
  try {
    surface = Skia.Surface.MakeOffscreen(outW, outH);
  } catch {
    // Some devices cannot initialize an offscreen GPU context.
  }
  surface ??= Skia.Surface.Make(outW, outH);
  if (!surface) {
    throw new Error("No se pudo procesar el filtro de la foto.");
  }
  return surface;
}

export async function encodeSurfaceToTempJpeg(
  surface: SkSurface,
  filterId: string,
  jpegQuality: number,
): Promise<string> {
  let rawSnapshot: SkImage | undefined;
  let rasterSnapshot: SkImage | undefined;
  try {
    surface.flush(true);
    rawSnapshot = surface.makeImageSnapshot();
    try {
      rasterSnapshot = rawSnapshot.makeNonTextureImage() ?? rawSnapshot;
    } catch {
      // CPU raster fallback surfaces already have readable pixels without a GPU context.
      rasterSnapshot = rawSnapshot;
    }
    const encoded = rasterSnapshot.encodeToBytes(ImageFormat.JPEG, jpegQuality);
    if (!encoded?.length) {
      throw new Error("No se pudo procesar el filtro de la foto.");
    }
    return await writeTempJpeg(encoded, `dark_${filterId}`);
  } finally {
    if (rasterSnapshot && rasterSnapshot !== rawSnapshot) {
      rasterSnapshot.dispose();
    }
    rawSnapshot?.dispose();
  }
}
