import assert from "node:assert/strict";
import test from "node:test";

import {
  clampExposureBias,
  clampZoomFactor,
  formatBrightnessLabel,
  formatExposureLabel,
  formatZoomLabel,
  resolveExpoNormalizedZoom,
  resolveNativeExposureBias,
  resolveNativeZoom,
} from "../src/utils/cameraHardwareControls.ts";

test("clampZoomFactor bounds zoom between 1x and 5x and handles invalid inputs", () => {
  assert.equal(clampZoomFactor(0.2), 1);
  assert.equal(clampZoomFactor(2.5), 2.5);
  assert.equal(clampZoomFactor(9), 5);
  assert.equal(clampZoomFactor(NaN), 1);
});

test("resolveNativeZoom maps user zoom factor into hardware controller min/max bounds", () => {
  assert.equal(resolveNativeZoom(1, { minZoom: 1, maxZoom: 8 }), 1);
  assert.equal(resolveNativeZoom(3, { minZoom: 1, maxZoom: 8 }), 3);
  assert.equal(resolveNativeZoom(5, { minZoom: 1, maxZoom: 3.2 }), 3.2);
});

test("resolveExpoNormalizedZoom normalizes 1x..5x into 0..1 range for Expo CameraView", () => {
  assert.equal(resolveExpoNormalizedZoom(1), 0);
  assert.equal(resolveExpoNormalizedZoom(3), 0.5);
  assert.equal(resolveExpoNormalizedZoom(5), 1);
});

test("clampExposureBias and resolveNativeExposureBias respect hardware EV limits", () => {
  assert.equal(clampExposureBias(-4), -2);
  assert.equal(clampExposureBias(1.5), 1.5);
  assert.equal(clampExposureBias(4), 2);
  assert.equal(clampExposureBias(NaN), 0);

  assert.equal(
    resolveNativeExposureBias(1.5, {
      supportsExposureBias: false,
      minExposureBias: -2,
      maxExposureBias: 2,
    }),
    null,
  );
  assert.equal(
    resolveNativeExposureBias(2, {
      supportsExposureBias: true,
      minExposureBias: -1.5,
      maxExposureBias: 1.5,
    }),
    1.5,
  );
});

test("formatZoomLabel, formatExposureLabel, and formatBrightnessLabel produce HUD-ready strings", () => {
  assert.equal(formatZoomLabel(1), "1.0x");
  assert.equal(formatZoomLabel(2.5), "2.5x");
  assert.equal(formatExposureLabel(0), "0.0 EV");
  assert.equal(formatExposureLabel(1.5), "+1.5 EV");
  assert.equal(formatExposureLabel(-1), "-1.0 EV");
  assert.equal(formatBrightnessLabel(-1.5), "OSCURO");
  assert.equal(formatBrightnessLabel(0), "NORMAL");
  assert.equal(formatBrightnessLabel(1.5), "CLARO");
});
