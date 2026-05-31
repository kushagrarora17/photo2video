import { access, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { execa } from "execa";
import { photo2video } from "../index.js";

const runIntegration = process.env.FFMPEG_INTEGRATION === "1";

async function ffmpegAvailable(): Promise<boolean> {
  try {
    await execa("ffmpeg", ["-version"]);
    await execa("ffprobe", ["-version"]);
    return true;
  } catch {
    return false;
  }
}

describe.runIf(runIntegration)("integration", () => {
  it("creates an MP4 from test images with the expected duration", async () => {
    const available = await ffmpegAvailable();
    if (!available) {
      console.warn("Skipping: ffmpeg/ffprobe not on PATH");
      return;
    }

    const tempDir = path.join(os.tmpdir(), `photo2video-integ-${Date.now()}`);
    const outputPath = path.join(tempDir, "output.mp4");
    await mkdir(tempDir, { recursive: true });

    const minimalPng = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    );

    try {
      await writeFile(path.join(tempDir, "01.png"), minimalPng);
      await writeFile(path.join(tempDir, "02.png"), minimalPng);

      const result = await photo2video({
        folderPath: tempDir,
        durationSeconds: 0.5,
        outputPath,
      });

      const durationProbe = await execa("ffprobe", [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        outputPath,
      ]);
      const duration = Number(durationProbe.stdout.trim());

      expect(result.imageCount).toBe(2);
      expect(duration).toBeGreaterThanOrEqual(0.95);
      expect(duration).toBeLessThanOrEqual(1.05);
      await access(outputPath);
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });
});
