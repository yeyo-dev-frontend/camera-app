import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

import type { processRecordedVideo } from "../src/services/video/processRecordedVideo.ts";
import { saveRecordedVideo } from "../src/services/video/saveRecordedVideo.ts";

const require = createRequire(import.meta.url);
const { code } = require("@babel/core").transformSync(
  readFileSync(
    new URL("../src/services/video/processRecordedVideo.ts", import.meta.url),
    "utf8",
  ),
  {
    filename: "processRecordedVideo.ts",
    configFile: false,
    babelrc: false,
    plugins: [
      require.resolve("@babel/plugin-transform-typescript"),
      require.resolve("@babel/plugin-transform-modules-commonjs"),
    ],
  },
);

function loadAdapter(exportFails = false) {
  const events: string[] = [];
  const modules: Record<string, unknown> = {
    "./saveRecordedVideo": { saveRecordedVideo },
    "../captureTiming": {
      measureCaptureStage: async (
        stage: string,
        action: () => Promise<unknown>,
      ) => {
        events.push(stage);
        return action();
      },
    },
    "./nightshotService": {
      exportNightshot: async () => {
        if (exportFails) throw new Error("encoder unavailable");
        return "file://processed.mp4";
      },
    },
    "../media-library/mediaLibraryService": {
      saveMediaToGallery: async (uri: string) => {
        events.push(`save:${uri}`);
      },
    },
    "../skia-photo/skiaDataLoader": {
      deleteTempFileQuietly: (uri: string) => {
        events.push(`delete:${uri}`);
      },
    },
  };
  const exports: { processRecordedVideo?: typeof processRecordedVideo } = {};
  new Function("require", "exports", code)((name: string) => {
    assert.ok(name in modules, `Unexpected native import: ${name}`);
    return modules[name];
  }, exports);
  return { process: exports.processRecordedVideo!, events };
}

test("production adapter reports processing then saving and times both stages", async () => {
  const { process, events } = loadAdapter();
  await process("file://source.mp4", "night", (phase) => events.push(phase));
  assert.deepEqual(events, [
    "processing",
    "video.nightshot",
    "saving",
    "video.gallery",
    "save:file://processed.mp4",
    "delete:file://processed.mp4",
    "delete:file://source.mp4",
  ]);
});

test("export failure advances to saving the original and surfaces degradation", async () => {
  const { process, events } = loadAdapter(true);
  const result = await process("file://source.mp4", "night", (phase) =>
    events.push(phase),
  );
  assert.ok(result.filterError instanceof Error);
  assert.deepEqual(events, [
    "processing",
    "video.nightshot",
    "saving",
    "video.gallery",
    "save:file://source.mp4",
    "delete:file://source.mp4",
  ]);
});

test("VHS adapter does not start a Nightshot export or show a processing phase", async () => {
  const { process, events } = loadAdapter();
  await process("file://source.mp4", "vhs", (phase) => events.push(phase));
  assert.deepEqual(events, [
    "saving",
    "video.gallery",
    "save:file://source.mp4",
    "delete:file://source.mp4",
  ]);
});
