import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { code } = require("@babel/core").transformSync(
  readFileSync(
    new URL("../src/services/sharing/shareHorrorCard.ts", import.meta.url),
    "utf8",
  ),
  {
    filename: "shareHorrorCard.ts",
    configFile: false,
    babelrc: false,
    plugins: [
      "@babel/plugin-transform-typescript",
      "@babel/plugin-transform-modules-commonjs",
    ],
  },
);

const params = {
  cardUri: "file:///card.jpg",
  summaryText: "report",
  caseId: "case",
};

function load({
  nativeAvailable = false,
  permission = true,
  shareError = false,
  os = "android",
} = {}) {
  const calls: string[] = [];
  const exports: {
    shareHorrorEvidenceCard?: (args: typeof params) => Promise<string>;
  } = {};
  const mockRequire = (name: string) => {
    if (name === "expo")
      return {
        requireOptionalNativeModule: (moduleName: string) =>
          moduleName === "ExpoSharing" && nativeAvailable ? {} : null,
      };
    if (name === "expo-sharing") {
      calls.push("load-expo-sharing");
      if (!nativeAvailable)
        throw new Error("Cannot find native module 'ExpoSharing'");
      return {
        isAvailableAsync: async () => true,
        shareAsync: async () => {
          calls.push("share-image");
          if (shareError) throw new Error("Share failed");
        },
      };
    }
    if (name === "react-native")
      return {
        Platform: { OS: os },
        Share: {
          share: async () => {
            calls.push("share-rn");
          },
        },
      };
    if (name === "../media-library/mediaLibraryService")
      return {
        ensureGalleryWriteAccess: async () => permission,
        saveMediaToGallery: async () => {
          calls.push("save-image");
        },
      };
    throw new Error(`Unexpected import ${name}`);
  };
  new Function("require", "exports", code)(mockRequire, exports);
  return { share: exports.shareHorrorEvidenceCard!, calls };
}

test("importing the sharing service never loads unavailable ExpoSharing", () => {
  const { calls } = load();
  assert.deepEqual(calls, []);
});

test("older Android APK saves the card and shares text without importing ExpoSharing", async () => {
  const { share, calls } = load();
  assert.equal(await share(params), "saved_and_text");
  assert.deepEqual(calls, ["save-image", "share-rn"]);
});

test("denied fallback gallery access never reports a saved card", async () => {
  const { share, calls } = load({ permission: false });
  await assert.rejects(share(params), /Permite guardar.*actualiza la app/);
  assert.deepEqual(calls, []);
});

test("available ExpoSharing is loaded on demand and shares the image", async () => {
  const { share, calls } = load({ nativeAvailable: true });
  assert.deepEqual(calls, []);
  assert.equal(await share(params), "image_only");
  assert.deepEqual(calls, ["load-expo-sharing", "share-image"]);
});

test("a real share failure does not silently save or open another share sheet", async () => {
  const { share, calls } = load({ nativeAvailable: true, shareError: true });
  await assert.rejects(share(params), /Share failed/);
  assert.deepEqual(calls, ["load-expo-sharing", "share-image"]);
});

test("iOS shares through React Native without requiring ExpoSharing", async () => {
  const { share, calls } = load({ os: "ios" });
  assert.equal(await share(params), "image_and_text");
  assert.deepEqual(calls, ["share-rn"]);
});
