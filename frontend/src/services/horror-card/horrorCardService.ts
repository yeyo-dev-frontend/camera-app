import {
  Skia,
  type SkData,
  type SkImage,
  type SkSurface,
} from "@shopify/react-native-skia";

import type { ParanormalReport } from "../../types/paranormal";
import { readSkDataFromUri } from "../skia-photo/skiaDataLoader";
import {
  createBestEffortSurface,
  encodeSurfaceToTempJpeg,
} from "../skia-photo/skiaSurfaceEncoder";
import {
  loadHorrorCardAssets,
  loadHorrorCardTypefaces,
} from "./horrorCardAssetLoader";
import { drawHorrorEvidenceCard } from "./horrorCardRenderer";
import { HORROR_CARD_HEIGHT, HORROR_CARD_WIDTH } from "./horrorCardTypes";

export interface GenerateHorrorEvidenceCardOptions {
  readonly photoUri: string;
  readonly report: ParanormalReport;
  readonly filterLabel?: string;
}

export async function generateHorrorEvidenceCard({
  photoUri,
  report,
  filterLabel,
}: GenerateHorrorEvidenceCardOptions): Promise<string> {
  if (!photoUri) {
    throw new Error("Se necesita una foto para generar la tarjeta de horror.");
  }

  let photoData: SkData | undefined;
  let photoImage: SkImage | null | undefined;
  let surface: SkSurface | undefined;

  try {
    const [loadedData, assets, typefaces] = await Promise.all([
      readSkDataFromUri(photoUri),
      loadHorrorCardAssets(),
      loadHorrorCardTypefaces(),
    ]);
    photoData = loadedData;
    photoImage = Skia.Image.MakeImageFromEncoded(photoData);
    if (!photoImage) {
      throw new Error("No se pudo decodificar la fotografía de evidencia.");
    }

    surface = createBestEffortSurface(HORROR_CARD_WIDTH, HORROR_CARD_HEIGHT);
    drawHorrorEvidenceCard(
      surface.getCanvas(),
      photoImage,
      { report, filterLabel },
      assets,
      typefaces,
    );

    const safeTag = report.caseId.replace(/[^a-zA-Z0-9_-]/g, "").toLowerCase();
    return await encodeSurfaceToTempJpeg(
      surface,
      `card_${safeTag || "evidence"}`,
      94,
    );
  } finally {
    surface?.dispose();
    photoImage?.dispose();
    photoData?.dispose();
  }
}
