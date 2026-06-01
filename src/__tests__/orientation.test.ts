import { describe, expect, it } from "vitest";
import {
  determineOrientation,
  getTargetSize,
  getTargetSizeFromDimensions,
  isPortraitDimensions,
} from "../orientation.js";
describe("isPortraitDimensions", () => {
  it("returns true when height > width", () => {
    expect(isPortraitDimensions({ width: 1080, height: 1920 })).toBe(true);
  });
  it("returns false when width >= height", () => {
    expect(isPortraitDimensions({ width: 1920, height: 1080 })).toBe(false);
    expect(isPortraitDimensions({ width: 1000, height: 1000 })).toBe(false);
  });
});
describe("determineOrientation", () => {
  it("chooses portrait when all images are portrait", () => {
    const dims = [
      { width: 1080, height: 1920 },
      { width: 900, height: 1600 },
    ];
    expect(determineOrientation(dims)).toBe("portrait");
  });
  it("chooses landscape when any image is not portrait", () => {
    const dims = [
      { width: 1080, height: 1920 },
      { width: 1920, height: 1080 },
    ];
    expect(determineOrientation(dims)).toBe("landscape");
  });
});
describe("getTargetSize", () => {
  it("returns 1080x1920 for portrait", () => {
    expect(getTargetSize("portrait")).toEqual({
      width: 1080,
      height: 1920,
      orientation: "portrait",
    });
  });
  it("returns 1920x1080 for landscape", () => {
    expect(getTargetSize("landscape")).toEqual({
      width: 1920,
      height: 1080,
      orientation: "landscape",
    });
  });
});
describe("getTargetSizeFromDimensions", () => {
  it("uses portrait FHD when all portrait", () => {
    const result = getTargetSizeFromDimensions([{ width: 800, height: 1200 }]);
    expect(result.width).toBe(1080);
    expect(result.height).toBe(1920);
    expect(result.orientation).toBe("portrait");
  });
  it("uses landscape FHD when mixed orientations", () => {
    const result = getTargetSizeFromDimensions([
      { width: 800, height: 1200 },
      { width: 1200, height: 800 },
    ]);
    expect(result.width).toBe(1920);
    expect(result.height).toBe(1080);
    expect(result.orientation).toBe("landscape");
  });
});
