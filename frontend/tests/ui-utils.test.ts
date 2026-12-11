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
  assert.equal(formatFaceEffectBadge("off"), "MÁSCARA");
  assert.equal(formatFaceEffectBadge("wraith"), "ESPECTRO");

  assert.deepEqual(
    buildPhotoCaptureFeedback({
      filterId: "original",
      filterName: "ORIGINAL",
      filterIntensity: 1,
      faceEffect: "off",
      faceEffectApplied: false,
    }),
    { captureLabel: "ORIGINAL", toastMessage: "FOTO ORIGINAL GUARDADA" },
  );

  assert.deepEqual(
    buildPhotoCaptureFeedback({
      filterId: "original",
      filterName: "ORIGINAL",
      filterIntensity: 1,
      faceEffect: "smile",
      faceEffectApplied: true,
    }),
    { captureLabel: "SONRISA", toastMessage: "SONRISA FACIAL GUARDADO" },
  );

  assert.deepEqual(
    buildPhotoCaptureFeedback({
      filterId: "abismo",
      filterName: "ABISMO",
      filterIntensity: 0.8,
      faceEffect: "possessed",
      faceEffectApplied: true,
    }),
    {
      captureLabel: "ABISMO · POSEÍDO",
      toastMessage: "ABISMO + POSEÍDO GUARDADO",
    },
  );
});

test("capture feedback does not claim a facial effect when detection found no face", () => {
  for (const faceEffect of ["possessed", "smile", "wraith"] as const) {
    for (const filterId of ["original", "abismo"]) {
      const result = buildPhotoCaptureFeedback({
        filterId,
        filterName: filterId.toUpperCase(),
        filterIntensity: 0.8,
        faceEffect,
        faceEffectApplied: false,
      });
      assert.equal(
        result.captureLabel,
        filterId === "original" ? "ORIGINAL" : "ABISMO 80%",
      );
      assert.match(result.toastMessage, /NO SE DETECTÓ ROSTRO/);
      assert.doesNotMatch(result.captureLabel, /POSEÍDO|SONRISA|ESPECTRO/);
    }
  }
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
