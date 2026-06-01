import type { ImageDimensions } from "./ffprobe.js";
export type VideoOrientation = "portrait" | "landscape";
export interface TargetSize {
  width: number;
  height: number;
  orientation: VideoOrientation;
}
export const PORTRAIT_SIZE = { width: 1080, height: 1920 } as const;
export const LANDSCAPE_SIZE = { width: 1920, height: 1080 } as const;
export function isPortraitDimensions(dimensions: ImageDimensions): boolean {
  return dimensions.height > dimensions.width;
}
export function determineOrientation(
  dimensionsList: ImageDimensions[],
): VideoOrientation {
  const allPortrait = dimensionsList.every(isPortraitDimensions);
  return allPortrait ? "portrait" : "landscape";
}
export function getTargetSize(orientation: VideoOrientation): TargetSize {
  if (orientation === "portrait") {
    return { ...PORTRAIT_SIZE, orientation };
  }
  return { ...LANDSCAPE_SIZE, orientation };
}
export function getTargetSizeFromDimensions(
  dimensionsList: ImageDimensions[],
): TargetSize {
  const orientation = determineOrientation(dimensionsList);
  return getTargetSize(orientation);
}
