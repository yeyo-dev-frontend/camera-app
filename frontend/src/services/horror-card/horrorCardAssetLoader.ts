import {
  FontStyle,
  Skia,
  type SkData,
  type SkTypeface,
} from "@shopify/react-native-skia";
import { Asset } from "expo-asset";

import { HORROR_ASSETS, HORROR_FONT_ASSETS } from "../../constants/theme";
import {
  getGhostHandprintSkImage,
  loadBundledSkImage,
  readSkDataFromUri,
} from "../skia-photo/skiaDataLoader";
import type { HorrorCardAssets, HorrorCardTypefaces } from "./horrorCardTypes";

let cachedAssetsPromise: Promise<HorrorCardAssets> | null = null;
let cachedTypefacesPromise: Promise<HorrorCardTypefaces> | null = null;

async function loadBundledTypeface(
  moduleId: number,
  fallbackFamily: string,
  bold: boolean,
): Promise<SkTypeface | null> {
  let data: SkData | null = null;
  try {
    const asset = Asset.fromModule(moduleId);
    if (!asset.localUri) await asset.downloadAsync();
    const uri = asset.localUri || asset.uri;
    if (uri) {
      data = await readSkDataFromUri(uri);
      const tf = Skia.Typeface.MakeFreeTypeFaceFromData(data);
      if (tf) return tf;
    }
  } catch {
    // Fall back to system typeface below if asset loading fails.
  } finally {
    data?.dispose();
  }

  try {
    const fontMgr = Skia.FontMgr.System();
    return fontMgr.matchFamilyStyle(
      fallbackFamily,
      bold ? FontStyle.Bold : FontStyle.Normal,
    );
  } catch {
    return null;
  }
}

export function loadHorrorCardAssets(): Promise<HorrorCardAssets> {
  if (cachedAssetsPromise) return cachedAssetsPromise;
  cachedAssetsPromise = Promise.all([
    loadBundledSkImage(HORROR_ASSETS.topBanner as number),
    loadBundledSkImage(HORROR_ASSETS.bottomBanner as number),
    getGhostHandprintSkImage(),
  ]).then(([topBanner, bottomBanner, handprint]) => ({
    topBanner,
    bottomBanner,
    handprint,
  }));
  return cachedAssetsPromise;
}

export function loadHorrorCardTypefaces(): Promise<HorrorCardTypefaces> {
  if (cachedTypefacesPromise) return cachedTypefacesPromise;
  cachedTypefacesPromise = Promise.all([
    loadBundledTypeface(HORROR_FONT_ASSETS.monoRegular, "monospace", false),
    loadBundledTypeface(HORROR_FONT_ASSETS.monoMedium, "monospace", true),
    loadBundledTypeface(HORROR_FONT_ASSETS.sansRegular, "sans-serif", false),
    loadBundledTypeface(HORROR_FONT_ASSETS.sansBold, "sans-serif", true),
  ]).then(([monoRegular, monoMedium, sansRegular, sansBold]) => ({
    monoRegular,
    monoMedium,
    sansRegular,
    sansBold,
  }));
  return cachedTypefacesPromise;
}
