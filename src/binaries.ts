import { access } from "node:fs/promises";
import path from "node:path";
const COMMON_BIN_DIRS = ["/opt/homebrew/bin", "/usr/local/bin"];
export const FFMPEG_INSTALL_HINT = `FFmpeg is required but was not found. Install FFmpeg, then ensure ffmpeg is on your PATH: macOS: brew install ffmpeg Ubuntu: sudo apt install ffmpeg Windows: winget install ffmpeg Or set FFMPEG_PATH to the full path of the ffmpeg binary, e.g.: export FFMPEG_PATH=/opt/homebrew/bin/ffmpeg `;
async function isExecutable(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}
export async function resolveBinary(
  name: "ffmpeg" | "ffprobe",
  envOverride?: string,
): Promise<string | null> {
  if (envOverride) {
    if (await isExecutable(envOverride)) {
      return envOverride;
    }
    return null;
  }
  const pathDirs = (process.env.PATH ?? "")
    .split(path.delimiter)
    .filter(Boolean);
  const searchDirs = [...pathDirs, ...COMMON_BIN_DIRS];
  for (const dir of searchDirs) {
    const candidate = path.join(dir, name);
    if (await isExecutable(candidate)) {
      return candidate;
    }
  }
  return null;
}
export async function resolveFfmpegPath(): Promise<string | null> {
  return resolveBinary("ffmpeg", process.env.FFMPEG_PATH);
}
export async function resolveFfprobePath(): Promise<string | null> {
  const ffprobePath = process.env.FFPROBE_PATH;
  if (ffprobePath) {
    return resolveBinary("ffprobe", ffprobePath);
  }
  const ffmpegPath = process.env.FFMPEG_PATH;
  if (ffmpegPath) {
    const sibling = path.join(path.dirname(ffmpegPath), "ffprobe");
    if (await isExecutable(sibling)) {
      return sibling;
    }
  }
  return resolveBinary("ffprobe");
}
export async function assertFfmpegAvailable(): Promise<string> {
  const ffmpegPath = await resolveFfmpegPath();
  if (!ffmpegPath) {
    throw new Error(FFMPEG_INSTALL_HINT);
  }
  return ffmpegPath;
}
