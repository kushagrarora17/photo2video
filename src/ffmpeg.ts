import { execa } from "execa";
import { assertFfmpegAvailable, FFMPEG_INSTALL_HINT } from "./binaries.js";
import type { TargetSize } from "./orientation.js";

export type FfmpegProgressHandler = (processedSeconds: number) => void;

export function buildContainFilter(target: TargetSize): string {
  const { width: w, height: h } = target;
  return `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2`;
}

export function buildFfmpegArgs(
  concatPath: string,
  outputPath: string,
  target: TargetSize,
  frameRate = 30,
  emitProgress = false,
): string[] {
  const filter = `${buildContainFilter(target)},fps=${frameRate}`;
  return [
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatPath,
    "-vf",
    filter,
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    ...(emitProgress ? ["-progress", "pipe:2", "-nostats"] : []),
    outputPath,
  ];
}

function parseOutTimeLine(line: string): number | null {
  if (line.startsWith("out_time_ms=")) {
    const value = Number(line.slice("out_time_ms=".length));
    if (Number.isFinite(value) && value >= 0) {
      return value / 1_000_000;
    }
  }

  if (line.startsWith("out_time=")) {
    const stamp = line.slice("out_time=".length).trim();
    const match = /^(\d+):(\d+):(\d+(?:\.\d+)?)$/.exec(stamp);
    if (!match) {
      return null;
    }

    const [, hours, minutes, seconds] = match;
    return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
  }

  return null;
}

function attachProgressListener(
  stderr: NodeJS.ReadableStream,
  onProgress: FfmpegProgressHandler,
): void {
  let pending = "";
  stderr.setEncoding("utf8");

  stderr.on("data", (chunk: string) => {
    pending += chunk;
    const lines = pending.split(/\r?\n/);
    pending = lines.pop() ?? "";

    for (const line of lines) {
      const seconds = parseOutTimeLine(line.trim());
      if (seconds !== null) {
        onProgress(seconds);
      }
    }
  });
}

export async function runFfmpeg(
  concatPath: string,
  outputPath: string,
  target: TargetSize,
  frameRate = 30,
  onProgress?: FfmpegProgressHandler,
): Promise<void> {
  const ffmpegPath = await assertFfmpegAvailable();
  const args = buildFfmpegArgs(
    concatPath,
    outputPath,
    target,
    frameRate,
    Boolean(onProgress),
  );

  try {
    const child = execa(ffmpegPath, args);

    if (onProgress && child.stderr) {
      attachProgressListener(child.stderr, onProgress);
    }

    await child;
  } catch (error) {
    const execError = error as {
      code?: string;
      stderr?: string;
      message?: string;
    };

    if (execError.code === "ENOENT") {
      throw new Error(FFMPEG_INSTALL_HINT);
    }

    const stderr = execError.stderr?.trim();
    const detail = stderr || execError.message || String(error);
    throw new Error(`ffmpeg failed:\n${detail}`);
  }
}
