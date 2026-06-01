import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("execa", () => ({
  execa: vi.fn(),
}));

vi.mock("../binaries.js", () => ({
  assertFfmpegAvailable: vi.fn().mockResolvedValue("/usr/bin/ffmpeg"),
  FFMPEG_INSTALL_HINT: "install ffmpeg",
}));

import { execa } from "execa";
import { buildContainFilter, buildFfmpegArgs, runFfmpeg } from "../ffmpeg.js";

const mockedExeca = vi.mocked(execa);

describe("buildContainFilter", () => {
  it("scales with aspect ratio decrease and pads to target", () => {
    const filter = buildContainFilter({
      width: 1920,
      height: 1080,
      orientation: "landscape",
    });

    expect(filter).toBe(
      "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2",
    );
  });
});

describe("buildFfmpegArgs", () => {
  it("builds concat demuxer args with libx264 and contain-plus-fps filter", () => {
    const args = buildFfmpegArgs(
      "/tmp/list.ffconcat",
      "output.mp4",
      { width: 1080, height: 1920, orientation: "portrait" },
      30,
    );

    expect(args).toContain("-f");
    expect(args).toContain("concat");
    expect(args).toContain("-safe");
    expect(args).toContain("0");
    expect(args).toContain("-i");
    expect(args).toContain("/tmp/list.ffconcat");
    expect(args).toContain("-vf");
    expect(args).toContain(
      "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,fps=30",
    );
    expect(args).not.toContain("-r");
    expect(args).toContain("-c:v");
    expect(args).toContain("libx264");
    expect(args).toContain("-pix_fmt");
    expect(args).toContain("yuv420p");
    expect(args).toContain("-movflags");
    expect(args).toContain("+faststart");
    expect(args.at(-1)).toBe("output.mp4");
  });
});

describe("runFfmpeg", () => {
  beforeEach(() => {
    mockedExeca.mockReset();
  });

  it("invokes ffmpeg with built args", async () => {
    mockedExeca.mockResolvedValue({ stdout: "", stderr: "" } as never);

    await runFfmpeg("/tmp/list.ffconcat", "out.mp4", {
      width: 1920,
      height: 1080,
      orientation: "landscape",
    });

    expect(mockedExeca).toHaveBeenCalledWith(
      "/usr/bin/ffmpeg",
      buildFfmpegArgs("/tmp/list.ffconcat", "out.mp4", {
        width: 1920,
        height: 1080,
        orientation: "landscape",
      }),
    );
  });

  it("throws with stderr on failure", async () => {
    mockedExeca.mockRejectedValue({
      stderr: "codec not found",
      message: "fail",
    });

    await expect(
      runFfmpeg("/tmp/list.ffconcat", "out.mp4", {
        width: 1920,
        height: 1080,
        orientation: "landscape",
      }),
    ).rejects.toThrow(/ffmpeg failed/);
    await expect(
      runFfmpeg("/tmp/list.ffconcat", "out.mp4", {
        width: 1920,
        height: 1080,
        orientation: "landscape",
      }),
    ).rejects.toThrow(/codec not found/);
  });
});
