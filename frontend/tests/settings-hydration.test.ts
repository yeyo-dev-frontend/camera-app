import assert from "node:assert/strict";
import test from "node:test";
import { selectUntouchedSettings } from "../src/utils/settingsHydration.ts";

test("late remote settings preserve edits while hydrating untouched fields", () => {
  const local = { flash: "off", photoQuality: "standard", showGuides: false };
  const remote = {
    flash: "on",
    photoQuality: "max",
    showGuides: true,
  } as const;
  const patch = selectUntouchedSettings(
    remote,
    new Set(["flash", "photoQuality"]),
  );
  assert.deepEqual(
    { ...local, ...patch },
    { flash: "off", photoQuality: "standard", showGuides: true },
  );
  assert.equal(remote.flash, "on");
});

test("reset optics remains authoritative even when values match initial defaults", () => {
  const patch = selectUntouchedSettings(
    { zoom: 4, exposureBias: -1 },
    new Set(["zoom", "exposureBias"]),
  );
  assert.deepEqual(
    { zoom: 1, exposureBias: 0, ...patch },
    { zoom: 1, exposureBias: 0 },
  );
});

test("changing zoom still allows untouched exposure to hydrate", () => {
  assert.deepEqual(
    selectUntouchedSettings({ zoom: 4, exposureBias: -1 }, new Set(["zoom"])),
    { exposureBias: -1 },
  );
});
