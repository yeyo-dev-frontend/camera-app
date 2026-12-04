import assert from "node:assert/strict";
import test from "node:test";

import { getVideoCaptureProfile } from "../src/services/video/videoCapturePolicy.ts";

test("the fast profile reduces encoded pixel count before Nightshot processing", () => {
  const fast = getVideoCaptureProfile("720p");
  const full = getVideoCaptureProfile("1080p");
  const pixels = (size: { width: number; height: number }) =>
    size.width * size.height;
  assert.ok(pixels(fast.targetResolution) < pixels(full.targetResolution) / 2);
  assert.equal(
    fast.targetResolution.width / fast.targetResolution.height,
    9 / 16,
  );
  assert.equal(fast.expoQuality, "720p");
  assert.ok(fast.targetBitRate < full.targetBitRate);
});

test("existing callers retain 1080p unless they select the fast profile", () => {
  assert.deepEqual(getVideoCaptureProfile(), getVideoCaptureProfile("1080p"));
});
