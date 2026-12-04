import assert from "node:assert/strict";
import test from "node:test";

import { createDeferredDisposal } from "../src/hooks/camera-filters/deferredDisposal.ts";

test("native output survives effect replay but stops accepting old callbacks", () => {
  let disposed = 0;
  let cancelled = 0;
  const timers: (() => void)[] = [];
  const lifetime = createDeferredDisposal(
    () => {
      disposed++;
    },
    450,
    ((fn: () => void) => {
      timers.push(fn);
      return timers.length;
    }) as unknown as typeof setTimeout,
    (() => {
      cancelled++;
    }) as typeof clearTimeout,
  );
  lifetime.activate();
  assert.equal(lifetime.isActive(), true);
  lifetime.deactivate();
  assert.equal(lifetime.isActive(), false);
  lifetime.activate();
  assert.equal(cancelled, 1);
  timers[0]();
  assert.equal(disposed, 0);
  assert.equal(lifetime.isActive(), true);
  lifetime.deactivate();
  timers[1]();
  timers[1]();
  assert.equal(disposed, 1);
  assert.equal(lifetime.isActive(), false);
});

test("activating a new output cannot revive callbacks from an old output", () => {
  const oldOutput = createDeferredDisposal(() => {}, 0);
  const newOutput = createDeferredDisposal(() => {}, 0);
  oldOutput.activate();
  oldOutput.deactivate();
  newOutput.activate();
  assert.equal(oldOutput.isActive(), false);
  assert.equal(newOutput.isActive(), true);
  newOutput.deactivate();
});
