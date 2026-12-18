import assert from "node:assert/strict";
import test from "node:test";

import {
  mergeStoredSettings,
  parseStoredSettings,
} from "../src/services/settings/localSettingsCodec.ts";

test("stored camera settings keep valid values, drop torch and junk", () => {
  const parsed = parseStoredSettings(
    JSON.stringify({
      flash: "auto",
      enableTorch: true,
      zoom: 2.5,
      photoQuality: "ultra",
      timerSeconds: 3,
      activeProfileId: "retrato_nocturno",
      __proto__: { polluted: true },
      extra: 1,
    }),
  );
  assert.deepEqual(parsed, {
    flash: "auto",
    timerSeconds: 3,
    zoom: 2.5,
    activeProfileId: "retrato_nocturno",
  });
  assert.deepEqual(parseStoredSettings("not json"), {});
  assert.deepEqual(parseStoredSettings(null), {});
  assert.deepEqual(
    mergeStoredSettings({ zoom: 2, flash: "on" }, { zoom: 1, showGuides: false }),
    { flash: "on", zoom: 1, showGuides: false },
  );
});
