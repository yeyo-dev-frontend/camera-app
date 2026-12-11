import { requireOptionalNativeModule } from "expo";

export interface NightshotNativeModule {
  exportAsync(uri: string): Promise<string>;
}

const nightshot =
  requireOptionalNativeModule<NightshotNativeModule>("Nightshot");

export function ensureNightshotAvailable(): void {
  if (!nightshot) {
    throw new Error("OJOS DE LA NOCHE REQUIERE INSTALAR LA NUEVA VERSIÓN");
  }
}

export async function exportNightshot(uri: string): Promise<string> {
  if (!nightshot) {
    throw new Error("OJOS DE LA NOCHE REQUIERE INSTALAR LA NUEVA VERSIÓN");
  }
  return nightshot.exportAsync(uri);
}
