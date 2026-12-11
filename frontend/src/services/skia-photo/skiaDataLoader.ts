import { Skia, type SkData, type SkImage } from "@shopify/react-native-skia";
import { Asset } from "expo-asset";
import { File } from "expo-file-system";

import { HORROR_ASSETS } from "../../constants/theme";
import type { FaceEffectMode } from "../../types/camera";

let cachedHandprintImage: SkImage | null = null;
let handprintLoadPromise: Promise<SkImage | null> | null = null;

type ActiveFaceMode = Exclude<FaceEffectMode, "off">;
const cachedFaceTextures: Partial<Record<ActiveFaceMode, SkImage | null>> = {};
const faceTexturePromises: Partial<
  Record<ActiveFaceMode, Promise<SkImage | null> | null>
> = {};

const FACE_TEXTURE_MODULES: Partial<Record<ActiveFaceMode, number>> = {
  possessed: HORROR_ASSETS.facePossessed as number,
  smile: HORROR_ASSETS.faceSmile as number,
  wraith: HORROR_ASSETS.faceWraith as number,
};

export async function readSkDataFromUri(uri: string): Promise<SkData> {
  try {
    const data = await Skia.Data.fromURI(uri);
    if (data) return data;
  } catch {}
  if (uri.startsWith("file://")) {
    return Skia.Data.fromBytes(await new File(uri).bytes());
  }
  throw new Error("No se pudo leer el archivo de imagen.");
}

export async function loadBundledSkImage(
  moduleId: number,
): Promise<SkImage | null> {
  let data: SkData | null = null;
  try {
    const asset = Asset.fromModule(moduleId);
    if (!asset.localUri) await asset.downloadAsync();
    const targetUri = asset.localUri || asset.uri;
    if (!targetUri) return null;
    data = await readSkDataFromUri(targetUri);
    return Skia.Image.MakeImageFromEncoded(data);
  } catch {
    return null;
  } finally {
    data?.dispose();
  }
}

export async function getGhostHandprintSkImage(): Promise<SkImage | null> {
  if (cachedHandprintImage) return cachedHandprintImage;
  if (handprintLoadPromise) return handprintLoadPromise;
  handprintLoadPromise = loadBundledSkImage(
    HORROR_ASSETS.ghostHandprint as number,
  ).then((img) => {
    cachedHandprintImage = img;
    handprintLoadPromise = null;
    return img;
  });
  return handprintLoadPromise;
}

export async function getHorrorFaceTextureSkImage(
  mode: ActiveFaceMode,
): Promise<SkImage | null> {
  const moduleId = FACE_TEXTURE_MODULES[mode];
  // Procedural masks (demon, skull, faceless) have no texture to load.
  if (moduleId === undefined) return null;
  if (cachedFaceTextures[mode]) return cachedFaceTextures[mode] ?? null;
  if (faceTexturePromises[mode]) return faceTexturePromises[mode] ?? null;
  const promise = loadBundledSkImage(moduleId).then((img) => {
    cachedFaceTextures[mode] = img;
    faceTexturePromises[mode] = null;
    return img;
  });
  faceTexturePromises[mode] = promise;
  return promise;
}

export function deleteTempFileQuietly(uri?: string | null): void {
  if (!uri || !uri.startsWith("file://")) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {}
}
