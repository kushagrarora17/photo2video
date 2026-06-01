# photo2video

Create a Full HD MP4 video from a folder of photos. Each photo is shown for a fixed duration; images are ordered by natural filename sort.

## Prerequisites

- **Node.js** v24 or later
- **FFmpeg** (`ffmpeg` binary) for video encoding

Image dimensions are read in Node.js; **ffprobe is optional**.

Install FFmpeg:

- macOS: `brew install ffmpeg`
- Ubuntu/Debian: `sudo apt install ffmpeg`
- Windows: [ffmpeg.org download](https://ffmpeg.org/download.html) or `winget install ffmpeg`

If `ffmpeg` is installed but not found (common after Homebrew on macOS), either add it to your `PATH` or set:

```bash
export FFMPEG_PATH=/opt/homebrew/bin/ffmpeg
```

## Install

```bash
npm install
npm run build
```

Link globally (optional):

```bash
npm link
```

## Usage

```bash
photo2video --path <folder-path> --duration <seconds> --output output.mp4
```

### Options

| Option       | Required | Default      | Description                        |
| ------------ | -------- | ------------ | ---------------------------------- |
| `--path`     | Yes      | —            | Folder containing photos           |
| `--duration` | Yes      | —            | Seconds each photo stays on screen |
| `--output`   | No       | `output.mp4` | Output MP4 file path               |

### Example

```bash
photo2video --path ./vacation --duration 3 --output vacation.mp4
```

Supported image formats: `.jpg`, `.jpeg`, `.png`, `.webp`

## Output

- **Format:** MP4 (H.264, `yuv420p`, faststart)
- **Resolution:** 1920×1080 (landscape) or 1080×1920 (portrait)
- **Orientation:** Portrait only if **all** images are portrait (`height > width`); otherwise landscape
- **Fit:** Contain — aspect ratio preserved, letterboxed/pillarboxed to fill the frame
- **Frame rate:** 30 fps

## Development

```bash
npm install
npm test
npm run build
node dist/cli.js --path ./photos --duration 2 --output out.mp4
```

### Integration tests

Requires FFmpeg on PATH:

```bash
FFMPEG_INTEGRATION=1 npm test
```

## License

MIT
