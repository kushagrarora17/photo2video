import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../binaries.js", () => ({
  assertFfmpegAvailable: vi.fn().mockResolvedValue("/usr/bin/ffmpeg"),
}));

vi.mock("../photos.js", () => ({
  discoverPhotos: vi.fn(),
}));

vi.mock("../ffprobe.js", () => ({
  getDimensionsForImages: vi.fn(),
}));

vi.mock("../orientation.js", () => ({
  getTargetSizeFromDimensions: vi.fn(),
}));

vi.mock("../ffconcat.js", () => ({
  createFfconcatFile: vi.fn(),
}));

vi.mock("../ffmpeg.js", () => ({
  runFfmpeg: vi.fn(),
}));

import { assertFfmpegAvailable } from "../binaries.js";
import { createFfconcatFile } from "../ffconcat.js";
import { getDimensionsForImages } from "../ffprobe.js";
import { runFfmpeg } from "../ffmpeg.js";
import { photo2video, validateDuration } from "../index.js";
import { getTargetSizeFromDimensions } from "../orientation.js";
import { discoverPhotos } from "../photos.js";

const mockedAssertFfmpegAvailable = vi.mocked(assertFfmpegAvailable);
const mockedCreateFfconcatFile = vi.mocked(createFfconcatFile);
const mockedGetDimensionsForImages = vi.mocked(getDimensionsForImages);
const mockedRunFfmpeg = vi.mocked(runFfmpeg);
const mockedGetTargetSizeFromDimensions = vi.mocked(
  getTargetSizeFromDimensions,
);
const mockedDiscoverPhotos = vi.mocked(discoverPhotos);

describe("validateDuration", () => {
  it("accepts positive numbers", () => {
    expect(() => validateDuration(1)).not.toThrow();
    expect(() => validateDuration(0.5)).not.toThrow();
  });

  it("rejects zero, negative, and non-finite values", () => {
    expect(() => validateDuration(0)).toThrow(/positive number/);
    expect(() => validateDuration(-1)).toThrow(/positive number/);
    expect(() => validateDuration(Number.NaN)).toThrow(/positive number/);
    expect(() => validateDuration(Number.POSITIVE_INFINITY)).toThrow(
      /positive number/,
    );
  });
});

describe("photo2video", () => {
  const target = {
    width: 1920,
    height: 1080,
    orientation: "landscape" as const,
  };

  beforeEach(() => {
    mockedAssertFfmpegAvailable.mockResolvedValue("/usr/bin/ffmpeg");
    mockedDiscoverPhotos.mockResolvedValue([
      "/photos/01.png",
      "/photos/02.png",
    ]);
    mockedGetDimensionsForImages.mockResolvedValue([
      { width: 800, height: 600 },
      { width: 1024, height: 768 },
    ]);
    mockedGetTargetSizeFromDimensions.mockReturnValue(target);
    mockedRunFfmpeg.mockReset();
  });

  it("does not force ffmpeg progress mode when no progress callback is provided", async () => {
    const cleanup = vi.fn().mockResolvedValue(undefined);
    mockedCreateFfconcatFile.mockResolvedValue({
      path: "/tmp/input.ffconcat",
      cleanup,
    });
    mockedRunFfmpeg.mockResolvedValue(undefined);

    const result = await photo2video({
      folderPath: "./photos",
      durationSeconds: 0.5,
      outputPath: "output.mp4",
    });

    expect(mockedRunFfmpeg).toHaveBeenCalledWith(
      "/tmp/input.ffconcat",
      path.resolve("output.mp4"),
      target,
      30,
      undefined,
    );
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(result.outputPath).toBe(path.resolve("output.mp4"));
  });

  it("deduplicates clamped progress updates and avoids a second completion event", async () => {
    const cleanup = vi.fn().mockResolvedValue(undefined);
    mockedCreateFfconcatFile.mockResolvedValue({
      path: "/tmp/input.ffconcat",
      cleanup,
    });
    mockedRunFfmpeg.mockImplementation(
      async (_concatPath, _outputPath, _target, _frameRate, onProgress) => {
        onProgress?.(0.4);
        onProgress?.(0.9);
        onProgress?.(1);
        onProgress?.(1.2);
      },
    );

    const updates: Array<{
      percentage: number;
      processedSeconds: number;
      totalSeconds: number;
    }> = [];

    await photo2video({
      folderPath: "./photos",
      durationSeconds: 0.5,
      onProgress: (progress) => {
        updates.push(progress);
      },
    });

    expect(updates).toEqual([
      { percentage: 40, processedSeconds: 0.4, totalSeconds: 1 },
      { percentage: 90, processedSeconds: 0.9, totalSeconds: 1 },
      { percentage: 100, processedSeconds: 1, totalSeconds: 1 },
    ]);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it("emits a final completion update when ffmpeg stops just short of the requested total", async () => {
    const cleanup = vi.fn().mockResolvedValue(undefined);
    mockedCreateFfconcatFile.mockResolvedValue({
      path: "/tmp/input.ffconcat",
      cleanup,
    });
    mockedRunFfmpeg.mockImplementation(
      async (_concatPath, _outputPath, _target, _frameRate, onProgress) => {
        onProgress?.(0.966667);
      },
    );

    const updates: Array<{
      percentage: number;
      processedSeconds: number;
      totalSeconds: number;
    }> = [];

    await photo2video({
      folderPath: "./photos",
      durationSeconds: 0.5,
      onProgress: (progress) => {
        updates.push(progress);
      },
    });

    expect(updates).toEqual([
      { percentage: 96.6667, processedSeconds: 0.966667, totalSeconds: 1 },
      { percentage: 100, processedSeconds: 1, totalSeconds: 1 },
    ]);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });
});
