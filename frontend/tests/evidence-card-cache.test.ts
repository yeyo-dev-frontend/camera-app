import assert from "node:assert/strict";
import test from "node:test";

import { createEvidenceCardCache } from "../src/services/horror-card/evidenceCardCache.ts";

test("concurrent card requests share generation and retain the file until every consumer releases", async () => {
  const deleted: string[] = [];
  const cache = createEvidenceCardCache((uri) => deleted.push(uri));
  cache.select("photo-a");
  let calls = 0;
  const generate = async () => {
    calls++;
    return "file://a.jpg";
  };
  const [preview, share] = await Promise.all([
    cache.acquire("photo-a", generate),
    cache.acquire("photo-a", generate),
  ]);
  assert.equal(calls, 1);
  assert.equal(preview?.uri, share?.uri);
  cache.select("photo-b");
  assert.deepEqual(deleted, []);
  preview?.release();
  preview?.release();
  assert.deepEqual(deleted, []);
  share?.release();
  assert.deepEqual(deleted, ["file://a.jpg"]);
});

test("selection change during generation discards stale results without affecting the new card", async () => {
  const deleted: string[] = [];
  const cache = createEvidenceCardCache((uri) => deleted.push(uri));
  let complete!: (uri: string) => void;
  cache.select("a");
  const old = cache.acquire(
    "a",
    () =>
      new Promise<string>((resolve) => {
        complete = resolve;
      }),
  );
  await Promise.resolve();
  cache.select("b");
  const current = await cache.acquire("b", async () => "file://b.jpg");
  complete("file://a.jpg");
  assert.equal(await old, null);
  assert.deepEqual(deleted, ["file://a.jpg"]);
  assert.equal(current?.uri, "file://b.jpg");
  current?.release();
  cache.select(null);
  assert.deepEqual(deleted, ["file://a.jpg", "file://b.jpg"]);
});

test("failed generation permits retry and closed cache does not generate files", async () => {
  const cache = createEvidenceCardCache(() => {});
  cache.select("a");
  await assert.rejects(
    cache.acquire("a", async () => {
      throw new Error("render failed");
    }),
    /render failed/,
  );
  const lease = await cache.acquire("a", async () => "file://retry.jpg");
  assert.equal(lease?.uri, "file://retry.jpg");
  lease?.release();
  cache.select(null);
  assert.equal(
    await cache.acquire("a", async () => {
      throw new Error("should not run");
    }),
    null,
  );
});
