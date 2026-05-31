import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
export function escapeFfconcatPath(filePath: string): string {
  return filePath.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}
export function buildFfconcatContent(
  imagePaths: string[],
  durationSeconds: number,
): string {
  if (imagePaths.length === 0) {
    throw new Error("Cannot build ffconcat file: no images provided");
  }
  const lines = ["ffconcat version 1.0"];
  for (let i = 0; i < imagePaths.length; i++) {
    const escaped = escapeFfconcatPath(imagePaths[i]!);
    lines.push(`file '${escaped}'`);
    lines.push(`duration ${durationSeconds}`);
  }
  return `${lines.join("\n")}\n`;
}
export interface FfconcatFile {
  path: string;
  cleanup: () => Promise<void>;
}
export async function createFfconcatFile(
  imagePaths: string[],
  durationSeconds: number,
): Promise<FfconcatFile> {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "photo2video-"));
  const concatPath = path.join(tempDir, "input.ffconcat");
  const content = buildFfconcatContent(imagePaths, durationSeconds);
  await writeFile(concatPath, content, "utf8");
  return {
    path: concatPath,
    cleanup: async () => {
      await rm(tempDir, { recursive: true, force: true });
    },
  };
}
