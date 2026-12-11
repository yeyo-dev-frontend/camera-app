import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import type { UsePhotoCaptureActionParams } from "../src/hooks/camera-controller/usePhotoCaptureAction.ts";
import type { UseVideoRecordActionParams } from "../src/hooks/camera-controller/useVideoRecordAction.ts";
import type { CameraRuntimeSnapshot } from "../src/types/camera.ts";
import { createBackgroundCaptureQueue } from "../src/services/capture/backgroundCaptureQueue.ts";

const require = createRequire(import.meta.url);
// Fresh queue per test file; tests await whenIdle() for background work.
const backgroundCaptureQueue = createBackgroundCaptureQueue(3, () => {});
function loadHook<T>(name: string, overrides: Record<string, unknown> = {}): T {
  const { code } = require("@babel/core").transformSync(
    readFileSync(
      new URL(`../src/hooks/camera-controller/${name}.ts`, import.meta.url),
      "utf8",
    ),
    {
      filename: `${name}.ts`,
      configFile: false,
      babelrc: false,
      plugins: [
        require.resolve("@babel/plugin-transform-typescript"),
        require.resolve("@babel/plugin-transform-modules-commonjs"),
      ],
    },
  );
  const modules: Record<string, unknown> = {
    react: {
      useCallback: (fn: unknown) => fn,
      useRef: (current: unknown) => ({ current }),
    },
    "../../constants/theme": {
      CAMERA_MODES: { PICTURE: "picture", VIDEO: "video" },
      PHOTO_QUALITY_CONFIG: { high: { sensorQuality: 0.92 } },
    },
    "../../services/captureTiming": {
      measureCaptureStage: (_: string, fn: () => unknown) => fn(),
      startCaptureTimer: () => () => {},
    },
    "../../services/haptics/hapticsService": {
      hapticsService: { mediumImpact() {}, heavyImpact() {}, lightImpact() {} },
    },
    "../../services/media-library/mediaLibraryService": {
      ensureGalleryWriteAccess: async () => true,
    },
    "../../services/permissions/permissionService": {
      ensurePermission: async () => true,
    },
    "../../services/skia-photo/skiaDataLoader": { deleteTempFileQuietly() {} },
    "../../services/video/nightshotService": { ensureNightshotAvailable() {} },
    "../../services/capture/backgroundCaptureQueue": { backgroundCaptureQueue },
    ...overrides,
  };
  const exports: Record<string, T> = {};
  new Function("require", "exports", code)((key: string) => {
    assert.ok(key in modules, `Unexpected import ${key}`);
    return modules[key];
  }, exports);
  return exports[name];
}

function common() {
  const runtimeRef = { current: {} as CameraRuntimeSnapshot };
  const phases: string[] = [];
  const messages: string[] = [];
  return {
    runtimeRef,
    phases,
    messages,
    setIsBusy: (value: boolean) => {
      runtimeRef.current.isBusy = value;
    },
    setIsRecording: (value: boolean) => {
      runtimeRef.current.isRecording = value;
    },
    setCapturePhase: (phase: string) => {
      phases.push(phase);
    },
    setMode() {},
    onCameraReadyChange() {},
    waitForCamera: async () => {},
    showToast: (message: string) => {
      messages.push(message);
    },
  };
}

test("photo frees the shutter right after the sensor and develops in the background", async () => {
  let finish!: (result: unknown) => void;
  let captures = 0;
  const state = common();
  const hook = loadHook<
    (p: UsePhotoCaptureActionParams) => () => Promise<void>
  >("usePhotoCaptureAction", {
    "../../services/photo/processCapturedPhoto": {
      processCapturedPhoto: () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    },
  });
  const action = hook({
    ...state,
    modeRef: { current: "picture" },
    cameraRef: {
      current: {
        takePictureAsync: async () => {
          captures++;
          return { uri: "source" };
        },
      },
    },
    setLastPhoto() {},
    triggerShutterBlink() {},
  });
  const first = action();
  await action();
  await first;
  assert.equal(captures, 1, "duplicate tap during capture is ignored");
  assert.equal(state.runtimeRef.current.isBusy, false);
  assert.equal(state.phases.at(-1), "idle");
  assert.equal(backgroundCaptureQueue.pending(), 1);
  finish({ photo: { uri: "filtered" }, message: "saved" });
  await backgroundCaptureQueue.whenIdle();
  assert.equal(state.runtimeRef.current.lastPhoto?.uri, "filtered");
  assert.equal(state.messages.at(-1), "saved");
});

test("permission denial releases the photo guard without capturing", async () => {
  const state = common();
  const hook = loadHook<
    (p: UsePhotoCaptureActionParams) => () => Promise<void>
  >("usePhotoCaptureAction", {
    "../../services/photo/processCapturedPhoto": {},
    "../../services/media-library/mediaLibraryService": {
      ensureGalleryWriteAccess: async () => false,
    },
  });
  await hook({
    ...state,
    modeRef: { current: "picture" },
    cameraRef: {
      current: {
        takePictureAsync: async () => assert.fail("permission denied"),
      },
    },
    setLastPhoto() {},
    triggerShutterBlink() {},
  })();
  assert.equal(state.runtimeRef.current.isBusy, false);
  assert.equal(state.phases.at(-1), "idle");
});

test("video starts once, stops and saves in the background", async () => {
  const state = common();
  let finishRecord!: (value: { uri: string }) => void;
  let finishSave!: () => void;
  let starts = 0;
  const hook = loadHook<(p: UseVideoRecordActionParams) => () => Promise<void>>(
    "useVideoRecordAction",
    {
      "../../services/video/processRecordedVideo": {
        processRecordedVideo: async (
          _uri: string,
          _effect: string,
          phase?: (p: string) => void,
        ) => {
          phase?.("saving");
          await new Promise<void>((resolve) => {
            finishSave = resolve;
          });
          return { filterError: null };
        },
      },
    },
  );
  const action = hook({
    ...state,
    modeRef: { current: "video" },
    videoMuted: true,
    videoEffect: "vhs",
    getMicPermission: async () => assert.fail(),
    requestMicPermission: async () => assert.fail(),
    cameraRef: {
      current: {
        recordAsync: () => {
          starts++;
          return new Promise((resolve) => {
            finishRecord = resolve;
          });
        },
        stopRecording: async () => {
          finishRecord({ uri: "video" });
        },
      },
    },
  });
  const recording = action();
  await action();
  for (let i = 0; i < 5; i++) await Promise.resolve();
  assert.equal(starts, 1);
  assert.equal(state.runtimeRef.current.isRecording, true);
  await action();
  await recording;
  assert.equal(state.runtimeRef.current.isBusy, false);
  assert.equal(state.runtimeRef.current.isRecording, false);
  assert.deepEqual(state.phases, [
    "preparing",
    "recording",
    "finalizing",
    "idle",
  ]);
  assert.equal(backgroundCaptureQueue.pending(), 1);
  finishSave();
  await backgroundCaptureQueue.whenIdle();
  assert.deepEqual(state.messages, ["GRABACIÓN SELLADA EN TU GALERÍA"]);
});

test("failed stop permits retry while recording is still active", async () => {
  const state = common();
  state.runtimeRef.current.isRecording = true;
  let stops = 0;
  const hook = loadHook<(p: UseVideoRecordActionParams) => () => Promise<void>>(
    "useVideoRecordAction",
    {
      "../../services/video/processRecordedVideo": {},
    },
  );
  const action = hook({
    ...state,
    modeRef: { current: "video" },
    videoMuted: true,
    videoEffect: "vhs",
    getMicPermission: async () => assert.fail(),
    requestMicPermission: async () => assert.fail(),
    cameraRef: {
      current: {
        stopRecording: async () => {
          stops++;
          throw new Error("temporary stop failure");
        },
      },
    },
  });
  await action();
  assert.equal(state.runtimeRef.current.isBusy, false);
  assert.equal(state.runtimeRef.current.isRecording, true);
  assert.equal(state.phases.at(-1), "recording");
  await action();
  assert.equal(stops, 2);
});

test("late stop rejection cannot overwrite finalized idle state", async () => {
  const state = common();
  state.runtimeRef.current.isRecording = true;
  const hook = loadHook<(p: UseVideoRecordActionParams) => () => Promise<void>>(
    "useVideoRecordAction",
    {
      "../../services/video/processRecordedVideo": {},
    },
  );
  const action = hook({
    ...state,
    modeRef: { current: "video" },
    videoMuted: true,
    videoEffect: "vhs",
    getMicPermission: async () => assert.fail(),
    requestMicPermission: async () => assert.fail(),
    cameraRef: {
      current: {
        stopRecording: async () => {
          state.setIsRecording(false);
          state.setIsBusy(false);
          state.setCapturePhase("idle");
          throw new Error("late rejection");
        },
      },
    },
  });
  await action();
  assert.equal(state.phases.at(-1), "idle");
  assert.equal(state.messages.length, 0);
});

test("Nightshot fallback reports the saved original and releases the capture guard", async () => {
  const state = common();
  const hook = loadHook<(p: UseVideoRecordActionParams) => () => Promise<void>>(
    "useVideoRecordAction",
    {
      "../../services/video/processRecordedVideo": {
        processRecordedVideo: async (
          _uri: string,
          _effect: string,
          phase?: (p: string) => void,
        ) => {
          phase?.("processing");
          phase?.("saving");
          return { filterError: new Error("encoder unavailable") };
        },
      },
    },
  );
  await hook({
    ...state,
    modeRef: { current: "video" },
    videoMuted: true,
    videoEffect: "night",
    getMicPermission: async () => assert.fail(),
    requestMicPermission: async () => assert.fail(),
    cameraRef: { current: { recordAsync: async () => ({ uri: "source" }) } },
  })();
  await backgroundCaptureQueue.whenIdle();
  assert.deepEqual(state.phases, ["preparing", "recording", "idle"]);
  assert.equal(state.runtimeRef.current.isBusy, false);
  assert.equal(state.runtimeRef.current.isRecording, false);
  assert.equal(
    state.messages.at(-1),
    "LOS OJOS DE LA NOCHE FALLARON: SE GUARDÓ EL VIDEO ORIGINAL",
  );
});

test("video gallery errors release the guard without announcing a successful save", async () => {
  const state = common();
  const hook = loadHook<(p: UseVideoRecordActionParams) => () => Promise<void>>(
    "useVideoRecordAction",
    {
      "../../services/video/processRecordedVideo": {
        processRecordedVideo: async () => {
          throw new Error("gallery full");
        },
      },
    },
  );
  await hook({
    ...state,
    modeRef: { current: "video" },
    videoMuted: true,
    videoEffect: "vhs",
    getMicPermission: async () => assert.fail(),
    requestMicPermission: async () => assert.fail(),
    cameraRef: { current: { recordAsync: async () => ({ uri: "source" }) } },
  })();
  await backgroundCaptureQueue.whenIdle();
  assert.equal(state.runtimeRef.current.isBusy, false);
  assert.equal(state.runtimeRef.current.isRecording, false);
  assert.equal(state.phases.at(-1), "idle");
  assert.deepEqual(state.messages, [
    "LA GRABACIÓN SE PERDIÓ EN LA NIEBLA: INTÉNTALO DE NUEVO",
  ]);
});

test("saturated queue keeps the shutter busy until a slot frees up", async () => {
  const queue = createBackgroundCaptureQueue(1, () => {});
  const order: string[] = [];
  let release!: () => void;
  const first = queue.run(
    () =>
      new Promise<void>((resolve) => {
        release = resolve;
      }),
  );
  assert.equal(queue.isSaturated(), true);
  const second = queue.run(async () => {
    order.push("second");
  });
  assert.equal(queue.pending(), 2);
  order.push("before-release");
  while (!release) await Promise.resolve();
  release();
  await Promise.all([first, second]);
  assert.deepEqual(order, ["before-release", "second"]);
  assert.equal(queue.pending(), 0);
  await queue.run(async () => {
    throw new Error("swallowed");
  });
  assert.equal(queue.pending(), 0);
});
