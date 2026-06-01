import { readdir } from "node:fs/promises";
import path from "node:path";
const DEFAULT_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});
export function isSupportedImage(
  filename: string,
  extensions = DEFAULT_EXTENSIONS,
): boolean {
  const ext = path.extname(filename).toLowerCase();
  return extensions.has(ext);
}
export async function discoverPhotos(
  folderPath: string,
  extensions = DEFAULT_EXTENSIONS,
): Promise<string[]> {
  const absoluteFolder = path.resolve(folderPath);
  let entries: string[];
  try {
    entries = await readdir(absoluteFolder);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Cannot read folder "${absoluteFolder}": ${message}`);
  }
  const photos = entries
    .filter((name) => isSupportedImage(name, extensions))
    .sort((a, b) => collator.compare(a, b))
    .map((name) => path.join(absoluteFolder, name));
  if (photos.length === 0) {
    throw new Error(
      `No supported images found in "${absoluteFolder}". Supported extensions: ${[...extensions].join(", ")}`,
    );
  }
  return photos;
}
