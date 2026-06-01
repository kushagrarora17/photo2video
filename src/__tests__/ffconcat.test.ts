import { describe, expect, it } from "vitest";
import { buildFfconcatContent, escapeFfconcatPath } from "../ffconcat.js";

describe("escapeFfconcatPath", () => {
  it("escapes backslashes and single quotes", () => {
    expect(escapeFfconcatPath("/tmp/foo's\\bar.jpg")).toBe(
      "/tmp/foo\\'s\\\\bar.jpg",
    );
  });
});

describe("buildFfconcatContent", () => {
  it("includes duration for every entry without repeating the last file", () => {
    const content = buildFfconcatContent(
      ["/photos/a.jpg", "/photos/b.jpg", "/photos/c.jpg"],
      2.5,
    );

    expect(content).toContain("ffconcat version 1.0");
    expect(content).toMatch(/file '\/photos\/a\.jpg'\nduration 2\.5/);
    expect(content).toMatch(/file '\/photos\/b\.jpg'\nduration 2\.5/);
    expect(content).toMatch(/file '\/photos\/c\.jpg'\nduration 2\.5/);
    expect(content).not.toMatch(
      /file '\/photos\/c\.jpg'\nfile '\/photos\/c\.jpg'/,
    );
    expect((content.match(/^duration /gm) ?? []).length).toBe(3);
  });

  it("handles a single image with an explicit duration", () => {
    const content = buildFfconcatContent(["/photos/only.jpg"], 1);

    expect(content).toBe(
      "ffconcat version 1.0\nfile '/photos/only.jpg'\nduration 1\n",
    );
  });

  it("escapes paths with spaces and quotes", () => {
    const content = buildFfconcatContent(["/my photos/img 1.jpg"], 3);

    expect(content).toContain("file '/my photos/img 1.jpg'");
  });
});
