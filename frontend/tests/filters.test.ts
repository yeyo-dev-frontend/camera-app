import assert from "node:assert/strict";
import test from "node:test";

import {
  CAMERA_FILTERS,
  DEFAULT_FILTER_ID,
  getFilterById,
  registerRemoteFilters,
} from "../src/constants/filters.ts";
import type { FilterPreset } from "../src/types/filters.ts";
import {
  clampIntensity,
  IDENTITY_COLOR_MATRIX,
  resolveFilter,
} from "../src/utils/filterSettings.ts";

test("zero intensity removes grading and textures for every preset", () => {
  for (const preset of CAMERA_FILTERS) {
    const filter = resolveFilter(preset, 0);
    assert.deepEqual(filter.colorMatrix, IDENTITY_COLOR_MATRIX);
    assert.equal(filter.grainOpacity, 0);
    assert.equal(filter.chromaticShift, 0);
    assert.equal(filter.scanlines, false);
    assert.equal(filter.scanlineOpacity, 0);
    for (const color of [...filter.edgeColors, filter.vignetteColor]) {
      assert.ok(color === "transparent" || color.endsWith(", 0)"));
    }
  }
});

test("NOIR produces equal RGB values and preserves alpha", () => {
  const { colorMatrix: matrix } = resolveFilter(getFilterById("noir"));
  assert.deepEqual(matrix.slice(0, 5), matrix.slice(5, 10));
  assert.deepEqual(matrix.slice(5, 10), matrix.slice(10, 15));
  assert.deepEqual(matrix.slice(15), [0, 0, 0, 1, 0]);
});

test("ABISMO darkens midtones into deep crimson-abyssal shadows instead of brightening", () => {
  const abismo = resolveFilter(getFilterById("abismo"), 1);
  const m = abismo.colorMatrix;
  // Evaluate midtone gray RGB=(0.5, 0.5, 0.5)
  const outR = m[0] * 0.5 + m[1] * 0.5 + m[2] * 0.5 + m[4];
  const outG = m[5] * 0.5 + m[6] * 0.5 + m[7] * 0.5 + m[9];
  const outB = m[10] * 0.5 + m[11] * 0.5 + m[12] * 0.5 + m[14];
  assert.ok(outR < 0.36 && outG < 0.28 && outB < 0.42);
  assert.ok(abismo.vignetteColor !== "transparent");
  assert.ok(abismo.grainOpacity >= 0.1);
});

test("half intensity interpolates color grading without mutating presets", () => {
  const preset = getFilterById("vhs");
  const before = JSON.stringify(preset);
  const filter = resolveFilter(preset, 0.5);
  filter.colorMatrix.forEach((value, index) => {
    assert.equal(
      value,
      IDENTITY_COLOR_MATRIX[index] +
        (preset.colorMatrix[index] - IDENTITY_COLOR_MATRIX[index]) / 2,
    );
  });
  assert.equal(filter.chromaticShift, preset.chromaticShift / 2);
  assert.equal(filter.grainOpacity, preset.grainOpacity / 2);
  assert.equal(JSON.stringify(preset), before);
});

test("invalid input is bounded and unknown filters keep the original default", () => {
  assert.equal(clampIntensity(-1), 0);
  assert.equal(clampIntensity(2), 1);
  assert.equal(clampIntensity(NaN), 1);
  assert.equal(clampIntensity(Infinity), 1);
  assert.equal(getFilterById("missing").id, DEFAULT_FILTER_ID);
  assert.deepEqual(
    resolveFilter(getFilterById("original"), 1).colorMatrix,
    IDENTITY_COLOR_MATRIX,
  );
});

test("registerRemoteFilters registers valid remote presets and ignores invalid ones", () => {
  const remotePreset: FilterPreset = {
    id: "ectoplasma",
    name: "ECTOPLASMA",
    subtitle: "Niebla cian espectral",
    accentColor: "#38bdf8",
    dotColor: "#06b6d4",
    colorMatrix: [...IDENTITY_COLOR_MATRIX],
    edgeColors: ["transparent", "transparent", "transparent"],
    vignetteColor: "transparent",
    scanlines: true,
    chromaticShift: 10,
    grainOpacity: 0.19,
  };
  const all = registerRemoteFilters([remotePreset, { id: "broken" }]);
  assert.ok(all.some((f) => f.id === "ectoplasma"));
  assert.ok(!all.some((f) => f.id === "broken"));
  assert.equal(getFilterById("ectoplasma").id, "ectoplasma");

  // Switching to base collection hides remote chips without breaking lookup of
  // previously registered remote presets.
  const baseOnly = registerRemoteFilters([]);
  assert.ok(!baseOnly.some((f) => f.id === "ectoplasma"));
  assert.equal(getFilterById("ectoplasma").id, "ectoplasma");
});
