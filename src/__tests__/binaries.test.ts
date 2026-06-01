import { describe, expect, it } from "vitest";
import { FFMPEG_INSTALL_HINT, resolveBinary } from "../binaries.js";
describe("resolveBinary", () => {
  it("returns null for nonexistent binary", async () => {
    const result = await resolveBinary("ffmpeg", "/nonexistent/ffmpeg-binary");
    expect(result).toBeNull();
  });
});
describe("FFMPEG_INSTALL_HINT", () => {
  it("mentions brew install", () => {
    expect(FFMPEG_INSTALL_HINT).toContain("brew install ffmpeg");
  });
});
