import assert from "node:assert/strict";
import test from "node:test";

import { normalizeFocusPoint } from "../src/utils/focusGeometry.ts";

test("normalizes view tap coordinates in upright unmirrored orientation", () => {
  const pt = normalizeFocusPoint(
    { x: 100, y: 300 },
    { width: 400, height: 600, orientation: "up", isMirrored: false },
  );
  assert.deepEqual(pt, { x: 0.25, y: 0.5 });
});

test("mirrors X before rotating across sensor orientations", () => {
  const left = normalizeFocusPoint(
    { x: 100, y: 300 },
    { width: 400, height: 600, orientation: "left", isMirrored: false },
  );
  assert.deepEqual(left, { x: 0.5, y: 0.75 });

  const rightMirrored = normalizeFocusPoint(
    { x: 100, y: 300 },
    { width: 400, height: 600, orientation: "right", isMirrored: true },
  );
  assert.deepEqual(rightMirrored, { x: 0.5, y: 0.75 });
});

test("clamps out-of-bounds taps and falls back to center when layout is 0", () => {
  assert.deepEqual(
    normalizeFocusPoint({ x: -20, y: 900 }, { width: 300, height: 400 }),
    { x: 0, y: 1 },
  );
  assert.deepEqual(
    normalizeFocusPoint({ x: 50, y: 50 }, { width: 0, height: 0 }),
    { x: 0.5, y: 0.5 },
  );
});

test("undoes horizontal aspect-fill cropping before sensor mapping", () => {
  const result = normalizeFocusPoint(
    { x: 0, y: 200 },
    {
      width: 300,
      height: 400,
      frameWidth: 800,
      frameHeight: 400,
    },
  );
  assert.deepEqual(result, { x: 0.3125, y: 0.5 });
});

test("undoes vertical cropping for a rotated sensor", () => {
  const result = normalizeFocusPoint(
    { x: 150, y: 0 },
    {
      width: 300,
      height: 400,
      frameWidth: 800,
      frameHeight: 400,
      orientation: "left",
    },
  );
  assert.ok(Math.abs(result.x - 1 / 6) < 1e-9);
  assert.equal(result.y, 0.5);
});

test("front mirror override cancels source mirroring", () => {
  const result = normalizeFocusPoint(
    { x: 100, y: 200 },
    {
      width: 400,
      height: 400,
      isMirrored: true,
      flipHorizontal: true,
    },
  );
  assert.deepEqual(result, { x: 0.25, y: 0.5 });
});
