import path from "node:path";
import { assertFfmpegAvailable } from "./binaries.js";
import { createFfconcatFile } from "./ffconcat.js";
import { runFfmpeg } from "./ffmpeg.js";
import { getDimensionsForImages } from "./ffprobe.js";
import { getTargetSizeFromDimensions } from "./orientation.js";
import { discoverPhotos } from "./photos.js";

export interface ConversionProgress {
  percentage: number;
  processedSeconds: number;
  totalSeconds: number;
}

export interface Photo2VideoOptions {
  folderPath: string;
  durationSeconds: number;
  outputPath?: string;
  onProgress?: (progress: ConversionProgress) => void;
}

export interface Photo2VideoResult {
  outputPath: string;
  imageCount: number;
  orientation: "portrait" | "landscape";
  width: number;
  height: number;
}

export function validateDuration(durationSeconds: number): void {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new Error(
      `Duration must be a positive number, got: ${durationSeconds}`,
    );
  }
}

export async function photo2video(
  options: Photo2VideoOptions,
): Promise<Photo2VideoResult> {
  const { folderPath, durationSeconds, onProgress } = options;
  const outputPath = path.resolve(options.outputPath ?? "output.mp4");

  validateDuration(durationSeconds);
  await assertFfmpegAvailable();

  const imagePaths = await discoverPhotos(folderPath);
  const dimensionsList = await getDimensionsForImages(imagePaths);
  const target = getTargetSizeFromDimensions(dimensionsList);
  const concatFile = await createFfconcatFile(imagePaths, durationSeconds);
  const totalSeconds = imagePaths.length * durationSeconds;
  let lastReportedSeconds = -1;

  const emitProgress = onProgress
    ? (processedSeconds: number) => {
        const clampedSeconds = Math.min(
          Math.max(processedSeconds, 0),
          totalSeconds,
        );
        if (clampedSeconds <= lastReportedSeconds) {
          return;
        }

        lastReportedSeconds = clampedSeconds;
        const percentage =
          totalSeconds > 0 ? (clampedSeconds / totalSeconds) * 100 : 100;

        onProgress({
          percentage,
          processedSeconds: clampedSeconds,
          totalSeconds,
        });
      }
    : undefined;

  try {
    await runFfmpeg(concatFile.path, outputPath, target, 30, emitProgress);
  } finally {
    await concatFile.cleanup();
  }

  if (onProgress && lastReportedSeconds < totalSeconds) {
    onProgress({
      percentage: 100,
      processedSeconds: totalSeconds,
      totalSeconds,
    });
  }

  return {
    outputPath,
    imageCount: imagePaths.length,
    orientation: target.orientation,
    width: target.width,
    height: target.height,
  };
}

export { discoverPhotos, isSupportedImage } from "./photos.js";
export { getImageDimensions, getDimensionsForImages } from "./ffprobe.js";
export type { ImageDimensions } from "./ffprobe.js";
export {
  determineOrientation,
  getTargetSize,
  getTargetSizeFromDimensions,
  isPortraitDimensions,
  PORTRAIT_SIZE,
  LANDSCAPE_SIZE,
} from "./orientation.js";
export type { TargetSize, VideoOrientation } from "./orientation.js";
export {
  buildFfconcatContent,
  escapeFfconcatPath,
  createFfconcatFile,
} from "./ffconcat.js";
export { buildContainFilter, buildFfmpegArgs, runFfmpeg } from "./ffmpeg.js";
