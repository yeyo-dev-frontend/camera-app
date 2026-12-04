import assert from "node:assert/strict";
import test from "node:test";
import { saveCapturedPhoto } from "../src/services/photo/saveCapturedPhoto.ts";

test("photo keeps source until gallery confirms and retains processed preview", async () => {
  const events: string[] = [];
  let confirm!: () => void;
  const task = saveCapturedPhoto("source", {
    process: async () => "filtered",
    save: async (uri) => {
      events.push(`save:${uri}`);
      await new Promise<void>((r) => {
        confirm = r;
      });
    },
    deleteTemp: (uri) => {
      events.push(`delete:${uri}`);
    },
  });
  await Promise.resolve();
  assert.deepEqual(events, ["save:filtered"]);
  confirm();
  assert.deepEqual(await task, { uri: "filtered", filterError: null });
  assert.deepEqual(events, ["save:filtered", "delete:source"]);
});

test("filter failure saves original and reports degraded result", async () => {
  const failure = new Error("GPU failed");
  const saved: string[] = [];
  const result = await saveCapturedPhoto("source", {
    process: async () => {
      throw failure;
    },
    save: async (uri) => {
      saved.push(uri);
    },
    deleteTemp: () => assert.fail("original must remain for preview"),
  });
  assert.equal(result.filterError, failure);
  assert.equal(result.uri, "source");
  assert.deepEqual(saved, ["source"]);
});

test("gallery failure deletes derived file but retains original for recovery", async () => {
  const removed: string[] = [];
  await assert.rejects(
    saveCapturedPhoto("source", {
      process: async () => "filtered",
      save: async () => {
        throw new Error("storage full");
      },
      deleteTemp: (uri) => {
        removed.push(uri);
      },
    }),
    /storage full/,
  );
  assert.deepEqual(removed, ["filtered"]);
});

test("original passthrough is never deleted", async () => {
  await saveCapturedPhoto("source", {
    process: async (uri) => uri,
    save: async () => {},
    deleteTemp: () => assert.fail("source is the preview"),
  });
});
