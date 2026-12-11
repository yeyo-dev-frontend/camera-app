import type { SkImage } from "@shopify/react-native-skia";

import { HORROR_ENTITY_ASSETS } from "../../constants/theme";
import type { ParanormalEntityId } from "../../types/paranormalEntity";
import {
  getGhostHandprintSkImage,
  loadBundledSkImage,
} from "../skia-photo/skiaDataLoader";

const cachedEntities: Partial<Record<ParanormalEntityId, SkImage | null>> = {};
const pendingEntityLoads: Partial<
  Record<ParanormalEntityId, Promise<SkImage | null> | null>
> = {};

/**
 * Lazily loads and caches the SkImage for a given paranormal entity silhouette.
 * Reuses the shared ghost handprint cache for `bloody_handprint`.
 */
export async function getParanormalEntitySkImage(
  entityId: ParanormalEntityId,
): Promise<SkImage | null> {
  if (entityId === "bloody_handprint") {
    return getGhostHandprintSkImage();
  }
  const existing = cachedEntities[entityId];
  if (existing) return existing;
  const inflight = pendingEntityLoads[entityId];
  if (inflight) return inflight;

  const promise = loadBundledSkImage(HORROR_ENTITY_ASSETS[entityId])
    .then((img) => {
      cachedEntities[entityId] = img;
      return img;
    })
    .finally(() => {
      pendingEntityLoads[entityId] = null;
    });
  pendingEntityLoads[entityId] = promise;
  return promise;
}
