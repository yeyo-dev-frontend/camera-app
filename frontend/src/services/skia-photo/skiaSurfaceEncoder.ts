import {
  ImageFormat,
  Skia,
  type SkImage,
  type SkSurface,
} from "@shopify/react-native-skia";
import { File, Paths } from "expo-file-system";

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
    rasterSnapshot = rawSnapshot.makeNonTextureImage() ?? rawSnapshot;
    const encoded = rasterSnapshot.encodeToBytes(ImageFormat.JPEG, jpegQuality);
    if (!encoded?.length) {
      throw new Error("No se pudo procesar el filtro de la foto.");
    }
    const outFile = new File(Paths.cache, `dark_${filterId}_${Date.now()}.jpg`);
    outFile.create({ intermediates: true, overwrite: true });
    await outFile.write(encoded);
    return outFile.uri;
  } finally {
    if (rasterSnapshot && rasterSnapshot !== rawSnapshot) {
      rasterSnapshot.dispose();
    }
    rawSnapshot?.dispose();
  }
}
