import assert from "node:assert/strict";
import test from "node:test";

import {
  saveRecordedVideo,
  type SaveRecordedVideoDependencies,
} from "../src/services/video/saveRecordedVideo.ts";

function setup(overrides: Partial<SaveRecordedVideoDependencies> = {}) {
  const events: [string, string][] = [];
  const deps: SaveRecordedVideoDependencies = {
    exportNightshot: async (uri: string) => {
      events.push(["export", uri]);
      return "file://green.mp4";
    },
    saveMedia: async (uri: string) => {
      events.push(["save", uri]);
    },
    deleteTemp: (uri: string) => events.push(["delete", uri]),
    ...overrides,
  };
  return { events, deps };
}

test("Nightshot saves the processed file before deleting either source", async () => {
  const { events, deps } = setup();
  assert.equal(
    (await saveRecordedVideo("file://original.mp4", "night", deps)).filterError,
    null,
  );
  assert.deepEqual(events, [
    ["export", "file://original.mp4"],
    ["save", "file://green.mp4"],
    ["delete", "file://green.mp4"],
    ["delete", "file://original.mp4"],
  ]);
});

test("VHS retains the existing recording without transcoding", async () => {
  const { events, deps } = setup();
  await saveRecordedVideo("file://original.mp4", "vhs", deps);
  assert.deepEqual(events, [
    ["save", "file://original.mp4"],
    ["delete", "file://original.mp4"],
  ]);
});

test("export failure preserves the recording in the gallery and reports degraded output", async () => {
  const error = new Error("encoder unavailable");
  const { events, deps } = setup({
    exportNightshot: async () => {
      throw error;
    },
  });
  assert.equal(
    (await saveRecordedVideo("file://original.mp4", "night", deps)).filterError,
    error,
  );
  assert.deepEqual(events, [
    ["save", "file://original.mp4"],
    ["delete", "file://original.mp4"],
  ]);
});

test("gallery failure keeps the original file for recovery", async () => {
  const { events, deps } = setup({
    saveMedia: async () => {
      throw new Error("gallery full");
    },
  });
  await assert.rejects(
    saveRecordedVideo("file://original.mp4", "night", deps),
    /gallery full/,
  );
  assert.deepEqual(events, [
    ["export", "file://original.mp4"],
    ["delete", "file://green.mp4"],
  ]);
});

test("Nightshot cannot silently report success without a new output file", async () => {
  for (const invalidOutput of ["", "file://original.mp4"]) {
    const { events, deps } = setup({
      exportNightshot: async () => invalidOutput,
    });
    const result = await saveRecordedVideo(
      "file://original.mp4",
      "night",
      deps,
    );
    assert.ok(result.filterError instanceof Error);
    assert.deepEqual(events, [
      ["save", "file://original.mp4"],
      ["delete", "file://original.mp4"],
    ]);
  }
});

test("failed original save never deletes the only captured video", async () => {
  const { events, deps } = setup({
    saveMedia: async () => {
      throw new Error("no storage");
    },
  });
  await assert.rejects(
    saveRecordedVideo("file://original.mp4", "vhs", deps),
    /no storage/,
  );
  assert.deepEqual(events, []);
});
