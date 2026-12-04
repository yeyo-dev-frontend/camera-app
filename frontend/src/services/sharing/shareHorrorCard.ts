import { requireOptionalNativeModule } from "expo";
import { Platform, Share } from "react-native";

import {
  ensureGalleryWriteAccess,
  saveMediaToGallery,
} from "../media-library/mediaLibraryService";

interface HorrorShareNativeModule {
  shareImageWithTextAsync(
    imageUri: string,
    text: string,
    dialogTitle: string,
  ): Promise<void>;
}

const horrorShareNative =
  requireOptionalNativeModule<HorrorShareNativeModule>("HorrorShare");

// expo-sharing requires its native module at import time. Probe first and load
// only on demand so an older development APK can still open the camera.
function getOptionalExpoSharing(): typeof import("expo-sharing") | null {
  if (Platform.OS !== "web" && !requireOptionalNativeModule("ExpoSharing")) {
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Probe the native binary before loading this optional integration.
    return require("expo-sharing") as typeof import("expo-sharing");
  } catch {
    return null;
  }
}

export class SharingUnavailableError extends Error {
  constructor() {
    super(
      "Permite guardar la tarjeta en la galería o actualiza la app para compartir la imagen directamente.",
    );
    this.name = "SharingUnavailableError";
  }
}

export type ShareHorrorCardOutcome =
  "image_and_text" | "image_only" | "saved_and_text";

export interface ShareHorrorEvidenceCardParams {
  readonly cardUri: string;
  readonly summaryText: string;
  readonly caseId: string;
}

export async function shareHorrorEvidenceCard({
  cardUri,
  summaryText,
  caseId,
}: ShareHorrorEvidenceCardParams): Promise<ShareHorrorCardOutcome> {
  const dialogTitle = `Expediente ${caseId}`;

  // Tier 1: Local native module shares BOTH horror card image + dossier text together.
  if (horrorShareNative?.shareImageWithTextAsync) {
    await horrorShareNative.shareImageWithTextAsync(
      cardUri,
      summaryText,
      dialogTitle,
    );
    return "image_and_text";
  }

  // Tier 2: On iOS, React Native Share supports local image URL + message together natively.
  if (Platform.OS === "ios") {
    await Share.share({
      url: cardUri,
      message: summaryText,
      title: dialogTitle,
    });
    return "image_and_text";
  }

  // Tier 3: Official expo-sharing shares the complete horror card image (which embeds the report).
  const sharing = getOptionalExpoSharing();
  if (sharing && (await sharing.isAvailableAsync())) {
    await sharing.shareAsync(cardUri, {
      mimeType: "image/jpeg",
      dialogTitle,
      UTI: "public.jpeg",
    });
    return "image_only";
  }

  // Tier 4: Graceful fallback for older Android APKs — persist the card to Gallery + share text.
  if (!(await ensureGalleryWriteAccess())) {
    throw new SharingUnavailableError();
  }
  await saveMediaToGallery(cardUri);
  await Share.share({ message: summaryText, title: dialogTitle });
  return "saved_and_text";
}

export async function saveHorrorCardToGallery(
  cardUri: string,
): Promise<boolean> {
  if (!(await ensureGalleryWriteAccess())) return false;
  await saveMediaToGallery(cardUri);
  return true;
}
