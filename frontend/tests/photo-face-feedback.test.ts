import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

import { saveCapturedPhoto } from "../src/services/photo/saveCapturedPhoto.ts";
import type { processCapturedPhoto } from "../src/services/photo/processCapturedPhoto.ts";
import { buildPhotoCaptureFeedback } from "../src/utils/faceEffectLabels.ts";
import { isLiveFaceFreshEnough } from "../src/utils/liveFaceAge.ts";

const require = createRequire(import.meta.url);
const { code } = require("@babel/core").transformSync(
  readFileSync(
    new URL("../src/services/photo/processCapturedPhoto.ts", import.meta.url),
    "utf8",
  ),
  {
    filename: "processCapturedPhoto.ts",
    configFile: false,
    babelrc: false,
    plugins: [
      "@babel/plugin-transform-typescript",
      "@babel/plugin-transform-modules-commonjs",
    ],
  },
);

function setup(faceEffectApplied: boolean, fail = false) {
  const saved: string[] = [];
  const deleted: string[] = [];
  const errors: unknown[] = [];
  const modules: Record<string, unknown> = {
    "../../constants/filters": {
      getFilterById: (id: string) => ({ name: id.toUpperCase() }),
    },
    "../../utils/faceEffectLabels": { buildPhotoCaptureFeedback },
    "../../utils/liveFaceAge": { isLiveFaceFreshEnough },
    "../captureTiming": {
      measureCaptureStage: (_: string, action: () => Promise<unknown>) =>
        action(),
    },
    "../media-library/mediaLibraryService": {
      saveMediaToGallery: async (uri: string) => {
        saved.push(uri);
      },
    },
    "../skia-photo/skiaDataLoader": {
      deleteTempFileQuietly: (uri: string) => {
        deleted.push(uri);
      },
    },
    "../skia-photo/skiaFilterService": {
      applyDarkFilterToPhoto: async () => {
        if (fail) throw new Error("render failed");
        return { uri: "file://processed.jpg", faceEffectApplied };
      },
    },
    "./saveCapturedPhoto": { saveCapturedPhoto },
  };
  const exported: { processCapturedPhoto?: typeof processCapturedPhoto } = {};
  new Function("require", "exports", "console", code)(
    (specifier: string) => {
      if (!(specifier in modules))
        throw new Error(`Unexpected import ${specifier}`);
      return modules[specifier];
    },
    exported,
    { error: (...args: unknown[]) => errors.push(args) },
  );
  return { process: exported.processCapturedPhoto!, saved, deleted, errors };
}

test("production photo adapter reports missing face without losing the selected color filter", async () => {
  const { process, saved, deleted } = setup(false);
  const phases: string[] = [];
  const result = await process(
    { uri: "file://sensor.jpg" },
    { filterId: "abismo", intensity: 0.8, faceEffect: "possessed" },
    (phase) => phases.push(phase),
  );
  assert.equal(result.photo.filterName, "ABISMO 80%");
  assert.match(result.message, /NO SE DETECTÓ ROSTRO/);
  assert.deepEqual(phases, ["processing", "saving"]);
  assert.deepEqual(saved, ["file://processed.jpg"]);
  assert.deepEqual(deleted, ["file://sensor.jpg"]);
});

test("production adapter claims facial output only when renderer confirms it", async () => {
  const { process } = setup(true);
  const result = await process(
    { uri: "file://sensor.jpg" },
    { filterId: "original", faceEffect: "smile" },
    () => {},
  );
  assert.equal(result.photo.filterName, "SONRISA");
  assert.equal(result.message, "SONRISA FACIAL GUARDADO");
});

test("render failure saves the original and never reports a facial effect", async () => {
  const { process, saved, deleted, errors } = setup(true, true);
  const result = await process(
    { uri: "file://sensor.jpg" },
    { filterId: "abismo", faceEffect: "wraith" },
    () => {},
  );
  assert.equal(result.photo.filterName, "ORIGINAL");
  assert.equal(
    result.message,
    "LA MALDICIÓN FALLÓ: SE GUARDÓ LA FOTO ORIGINAL",
  );
  assert.deepEqual(saved, ["file://sensor.jpg"]);
  assert.deepEqual(deleted, []);
  assert.equal(errors.length, 1);
});
