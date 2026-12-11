import assert from "node:assert/strict";
import test from "node:test";

import {
  isLiveFaceFreshEnough,
  LIVE_FACE_TAP_GRACE_MS,
  resolveLiveFaceAgeMs,
} from "../src/utils/liveFaceAge.ts";

test("without a detection the live face never counts as fresh", () => {
  assert.equal(resolveLiveFaceAgeMs(0, 1000, 1200), Number.POSITIVE_INFINITY);
});

test("JS stalls between tap and shutter do not age the face", () => {
  // Detection 300 ms before the tap; the shutter fires 1.1 s later because
  // preparing the capture kept the JS thread busy.
  assert.equal(resolveLiveFaceAgeMs(10_000, 10_300, 11_400), 300);
});

test("a detection after the tap is measured at the shutter", () => {
  assert.equal(resolveLiveFaceAgeMs(10_500, 10_300, 10_700), 200);
});

test("countdowns fall back to the age at the shutter", () => {
  const tap = 10_300;
  const shutter = tap + LIVE_FACE_TAP_GRACE_MS + 1500;
  assert.equal(resolveLiveFaceAgeMs(10_000, tap, shutter), shutter - 10_000);
});

test("without a tap time the age is measured at the shutter", () => {
  assert.equal(resolveLiveFaceAgeMs(10_000, undefined, 10_450), 450);
});

test("only recent live faces skip the still detection", () => {
  const face = { bounds: {} };
  assert.equal(
    isLiveFaceFreshEnough({ liveFace: face, liveFaceAgeMs: 300 }),
    true,
  );
  assert.equal(
    isLiveFaceFreshEnough({ liveFace: face, liveFaceAgeMs: 700 }),
    false,
  );
  assert.equal(isLiveFaceFreshEnough({ liveFace: face }), false);
  assert.equal(
    isLiveFaceFreshEnough({ liveFace: null, liveFaceAgeMs: 100 }),
    false,
  );
});
