import { File, Paths } from "expo-file-system";

let nextFileId = 0;

/** Owns partial-file cleanup; callers own a successfully returned JPEG. */
export async function writeTempJpeg(
  bytes: Uint8Array,
  label: string,
): Promise<string> {
  if (!bytes.length) throw new Error("La imagen JPEG está vacía.");
  const safeLabel = label.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48);
  const file = new File(
    Paths.cache,
    `${safeLabel}_${Date.now()}_${nextFileId++}.jpg`,
  );
  // Never overwrite another capture, even if the JS runtime was reloaded.
  file.create({ intermediates: true, overwrite: false });
  try {
    await file.write(bytes);
    return file.uri;
  } catch (error) {
    try {
      file.delete();
    } catch {
      // Preserve the write error if cleanup also fails (for example disk full).
    }
    throw error;
  }
}
