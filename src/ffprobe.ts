import { readFile } from "node:fs/promises";
import { imageSize } from "image-size";
import { execa } from "execa";
import { resolveFfprobePath } from "./binaries.js";
export interface ImageDimensions {
  width: number;
  height: number;
}
interface FfprobeStream {
  width?: number;
  height?: number;
}
interface FfprobeJson {
  streams?: FfprobeStream[];
}
export async function getImageDimensionsFromFile(
  imagePath: string,
): Promise<ImageDimensions> {
  const buffer = await readFile(imagePath);
  const result = imageSize(buffer);
  if (!result.width || !result.height) {
    throw new Error(`Could not read dimensions from "${imagePath}"`);
  }
  return { width: result.width, height: result.height };
}
async function getImageDimensionsFromFfprobe(
  imagePath: string,
  ffprobePath: string,
): Promise<ImageDimensions> {
  const result = await execa(ffprobePath, [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=width,height",
    "-of",
    "json",
    imagePath,
  ]);
  let parsed: FfprobeJson;
  try {
    parsed = JSON.parse(result.stdout) as FfprobeJson;
  } catch {
    throw new Error(`ffprobe returned invalid JSON for "${imagePath}"`);
  }
  const stream = parsed.streams?.[0];
  const width = stream?.width;
  const height = stream?.height;
  if (
    typeof width !== "number" ||
    typeof height !== "number" ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error(
      `ffprobe could not determine dimensions for "${imagePath}"`,
    );
  }
  return { width, height };
}
export async function getImageDimensions(
  imagePath: string,
): Promise<ImageDimensions> {
  try {
    return await getImageDimensionsFromFile(imagePath);
  } catch (fileError) {
    const ffprobePath = await resolveFfprobePath();
    if (!ffprobePath) {
      const detail =
        fileError instanceof Error ? fileError.message : String(fileError);
      throw new Error(
        `Could not read image dimensions for "${imagePath}": ${detail}`,
      );
    }
    try {
      return await getImageDimensionsFromFfprobe(imagePath, ffprobePath);
    } catch (ffprobeError) {
      const fileDetail =
        fileError instanceof Error ? fileError.message : String(fileError);
      const probeDetail =
        ffprobeError instanceof Error
          ? ffprobeError.message
          : String(ffprobeError);
      throw new Error(
        `Could not read image dimensions for "${imagePath}". ` +
          `image-size: ${fileDetail}; ffprobe: ${probeDetail}`,
      );
    }
  }
}
export async function getDimensionsForImages(
  imagePaths: string[],
): Promise<ImageDimensions[]> {
  return Promise.all(
    imagePaths.map((imagePath) => getImageDimensions(imagePath)),
  );
}
