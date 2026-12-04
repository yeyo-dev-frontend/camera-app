export interface SaveCapturedPhotoDependencies {
  readonly process: (uri: string) => Promise<string>;
  readonly save: (uri: string) => Promise<unknown>;
  readonly deleteTemp: (uri: string) => void;
}

// Never delete the sensor file until the gallery confirms persistence.
// A failed effect still saves the original, just like the video pipeline.
export async function saveCapturedPhoto(
  originalUri: string,
  { process, save, deleteTemp }: SaveCapturedPhotoDependencies,
): Promise<{ uri: string; filterError: unknown }> {
  let uri = originalUri;
  let filterError: unknown = null;
  try {
    uri = await process(originalUri);
    if (!uri) throw new Error("El filtro no generó una imagen.");
  } catch (error) {
    filterError = error;
    uri = originalUri;
  }
  try {
    await save(uri);
  } catch (error) {
    if (uri !== originalUri) deleteTemp(uri);
    throw error;
  }
  if (uri !== originalUri) deleteTemp(originalUri);
  return { uri, filterError };
}
