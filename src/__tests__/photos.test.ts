import { mkdir, mkdtemp, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { discoverPhotos, isSupportedImage } from "../photos.js";
describe("isSupportedImage", () => {
  it("accepts common image extensions", () => {
    expect(isSupportedImage("photo.jpg")).toBe(true);
    expect(isSupportedImage("photo.JPEG")).toBe(true);
    expect(isSupportedImage("photo.png")).toBe(true);
    expect(isSupportedImage("photo.webp")).toBe(true);
  });
  it("rejects non-image extensions", () => {
    expect(isSupportedImage("notes.txt")).toBe(false);
    expect(isSupportedImage("video.mp4")).toBe(false);
  });
});
describe("discoverPhotos", () => {
  let tempDir: string;
  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), "photo2video-test-"));
  });
  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });
  it("returns images sorted by natural filename order", async () => {
    await writeFile(path.join(tempDir, "img10.jpg"), "");
    await writeFile(path.join(tempDir, "img2.jpg"), "");
    await writeFile(path.join(tempDir, "img1.jpg"), "");
    await writeFile(path.join(tempDir, "notes.txt"), "");
    const photos = await discoverPhotos(tempDir);
    expect(photos).toHaveLength(3);
    expect(photos.map((p) => path.basename(p))).toEqual([
      "img1.jpg",
      "img2.jpg",
      "img10.jpg",
    ]);
  });
  it("throws when folder has no supported images", async () => {
    await writeFile(path.join(tempDir, "notes.txt"), "");
    await expect(discoverPhotos(tempDir)).rejects.toThrow(
      /No supported images/,
    );
  });
  it("throws when folder does not exist", async () => {
    await expect(discoverPhotos("/nonexistent/path/xyz")).rejects.toThrow(
      /Cannot read folder/,
    );
  });
});
