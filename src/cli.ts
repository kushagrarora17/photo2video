#!/usr/bin/env node

import { Command } from "commander";
import { photo2video } from "./index.js";

const BAR_WIDTH = 32;

function renderProgressBar(percentage: number): string {
  const clamped = Math.max(0, Math.min(100, percentage));
  const filled = Math.round((clamped / 100) * BAR_WIDTH);
  const empty = BAR_WIDTH - filled;
  const percent = Math.floor(clamped).toString().padStart(3, " ");

  return `[${"#".repeat(filled)}${"-".repeat(empty)}] ${percent}%`;
}

const program = new Command();

program
  .name("photo2video")
  .description("Create an FHD MP4 video from a folder of photos")
  .requiredOption("--path <folder>", "Folder containing photos")
  .requiredOption(
    "--duration <seconds>",
    "Duration each photo stays on screen (seconds)",
    parseFloat,
  )
  .option("--output <file>", "Output MP4 file path", "output.mp4")
  .action(
    async (options: { path: string; duration: number; output: string }) => {
      const showProgress = process.stdout.isTTY;
      let progressRendered = false;

      try {
        const result = await photo2video({
          folderPath: options.path,
          durationSeconds: options.duration,
          outputPath: options.output,
          onProgress: showProgress
            ? (progress) => {
                progressRendered = true;
                process.stdout.write(
                  `\r${renderProgressBar(progress.percentage)}`,
                );
              }
            : undefined,
        });

        if (progressRendered) {
          process.stdout.write("\n");
        }

        console.log(`Created ${result.outputPath}`);
        console.log(
          ` ${result.imageCount} images, ${result.orientation} ${result.width}x${result.height}`,
        );
      } catch (error) {
        if (progressRendered) {
          process.stdout.write("\n");
        }

        const message = error instanceof Error ? error.message : String(error);
        console.error(`Error: ${message}`);
        process.exitCode = 1;
      }
    },
  );

program.parse();
