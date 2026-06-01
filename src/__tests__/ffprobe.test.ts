import { mkdtemp, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getImageDimensions } from "../ffprobe.js";
const minimalPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
describe("getImageDimensions", () => {
  let tempDir: string;
  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), "photo2video-dim-"));
  });
  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });
  it("reads dimensions via image-size without ffprobe", async () => {
    const imagePath = path.join(tempDir, "test.png");
    await writeFile(imagePath, minimalPng);
    const dims = await getImageDimensions(imagePath);
    expect(dims.width).toBe(1);
    expect(dims.height).toBe(1);
  });
});
