import { requireOptionalNativeModule } from "expo";

export interface NightshotNativeModule {
  exportAsync(uri: string): Promise<string>;
}

const nightshot =
  requireOptionalNativeModule<NightshotNativeModule>("Nightshot");

export function ensureNightshotAvailable(): void {
  if (!nightshot) {
    throw new Error("NIGHTSHOT REQUIERE INSTALAR LA NUEVA COMPILACIÓN");
  }
}

export async function exportNightshot(uri: string): Promise<string> {
  if (!nightshot) {
    throw new Error("NIGHTSHOT REQUIERE INSTALAR LA NUEVA COMPILACIÓN");
  }
  return nightshot.exportAsync(uri);
}
