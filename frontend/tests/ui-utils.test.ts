import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPhotoCaptureFeedback,
  formatFaceEffectBadge,
  getFaceEffectLabel,
} from "../src/utils/faceEffectLabels.ts";
import {
  mapHudDisplayModeToSettings,
  mapLightingModeToSettings,
  resolveHudDisplayMode,
  resolveLightingMode,
} from "../src/utils/settingsModalModes.ts";

test("faceEffectLabels formats badges and capture feedback consistently", () => {
  assert.equal(getFaceEffectLabel("off"), null);
  assert.equal(getFaceEffectLabel("possessed"), "POSEÍDO");
  assert.equal(formatFaceEffectBadge("off"), "ROSTRO");
  assert.equal(formatFaceEffectBadge("wraith"), "ESPECTRO");

  assert.deepEqual(
    buildPhotoCaptureFeedback({
      filterId: "original",
      filterName: "ORIGINAL",
      filterIntensity: 1,
      faceEffect: "off",
    }),
    { captureLabel: "ORIGINAL", toastMessage: "FOTO ORIGINAL GUARDADA" },
  );

  assert.deepEqual(
    buildPhotoCaptureFeedback({
      filterId: "original",
      filterName: "ORIGINAL",
      filterIntensity: 1,
      faceEffect: "smile",
    }),
    { captureLabel: "SONRISA", toastMessage: "SONRISA FACIAL GUARDADO" },
  );

  assert.deepEqual(
    buildPhotoCaptureFeedback({
      filterId: "abismo",
      filterName: "ABISMO",
      filterIntensity: 0.8,
      faceEffect: "possessed",
    }),
    {
      captureLabel: "ABISMO · POSEÍDO",
      toastMessage: "ABISMO + POSEÍDO GUARDADO",
    },
  );
});

test("settingsModalModes round-trips lighting and HUD display modes", () => {
  assert.equal(resolveLightingMode("off", true), "torch");
  assert.equal(resolveLightingMode("on", false), "flash");
  assert.equal(resolveLightingMode("auto", false), "auto");
  assert.equal(resolveLightingMode("off", false), "off");

  assert.deepEqual(mapLightingModeToSettings("torch"), {
    flash: "off",
    enableTorch: true,
  });
  assert.deepEqual(mapLightingModeToSettings("flash"), {
    flash: "on",
    enableTorch: false,
  });

  assert.equal(resolveHudDisplayMode(true, true, false), "full");
  assert.equal(resolveHudDisplayMode(true, false, false), "filters");
  assert.equal(resolveHudDisplayMode(false, false, false), "clean");

  assert.deepEqual(mapHudDisplayModeToSettings("filters"), {
    showFilterBar: true,
    showParanormalOverlay: false,
    showGuides: false,
  });
});
