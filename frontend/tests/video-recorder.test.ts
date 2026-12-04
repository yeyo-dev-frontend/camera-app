import assert from "node:assert/strict";
import test from "node:test";

import {
  createVideoRecorderBridge,
  type NativeRecorderLike,
} from "../src/services/video/createVideoRecorderBridge.ts";

test("stop while preparing still finalizes the recording and returns a file URI", async () => {
  let release!: (recorder: NativeRecorderLike) => void;
  let finish!: (path: string) => void;
  let stops = 0;
  const recorder: NativeRecorderLike = {
    startRecording: async (callback) => {
      finish = callback;
    },
    stopRecording: async () => {
      stops++;
      finish("/cache/video.mp4");
    },
  };
  const bridge = createVideoRecorderBridge(
    () =>
      new Promise<NativeRecorderLike>((resolve) => {
        release = resolve;
      }),
  );
  const video = bridge.recordAsync();
  await bridge.stopRecording();
  release(recorder);
  assert.deepEqual(await video, { uri: "file:///cache/video.mp4" });
  assert.equal(stops, 1);
});

test("recording failures reject and permit another recording", async () => {
  const bridge = createVideoRecorderBridge(async () => {
    throw new Error("no microphone");
  });
  await assert.rejects(bridge.recordAsync(), /no microphone/);
  await assert.rejects(bridge.recordAsync(), /no microphone/);
});

test("duplicate starts are rejected without replacing the original recording", async () => {
  let finish!: (path: string) => void;
  const bridge = createVideoRecorderBridge(async () => ({
    startRecording: async (callback) => {
      finish = callback;
    },
    stopRecording: async () => finish("file:///cache/video.mp4"),
  }));
  const video = bridge.recordAsync();
  await assert.rejects(bridge.recordAsync(), /activa/);
  await bridge.stopRecording();
  assert.deepEqual(await video, { uri: "file:///cache/video.mp4" });
});

test("native recorder is released only after stop settles and never cancelled", async () => {
  let finish!: (path: string) => void;
  let releaseStop!: () => void;
  let disposed = 0;
  const bridge = createVideoRecorderBridge(async () => ({
    startRecording: async (callback) => {
      finish = callback;
    },
    stopRecording: () =>
      new Promise<void>((resolve) => {
        finish("/cache/video.mp4");
        releaseStop = resolve;
      }),
    dispose: () => {
      disposed += 1;
    },
  }));
  const result = bridge.recordAsync();
  await new Promise<void>((resolve) => setImmediate(resolve));
  const stop = bridge.stopRecording();
  assert.deepEqual(await result, { uri: "file:///cache/video.mp4" });
  assert.equal(disposed, 0);
  releaseStop();
  await stop;
  assert.equal(disposed, 1);
  await bridge.stopRecording();
  assert.equal(disposed, 1);
});

test("stop errors reject the result, release native resources and allow retry", async () => {
  let disposed = 0;
  const bridge = createVideoRecorderBridge(async () => ({
    startRecording: async () => {},
    stopRecording: async () => {
      throw new Error("encoder stopped");
    },
    dispose: () => {
      disposed += 1;
    },
  }));
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const result = bridge.recordAsync();
    const failure = assert.rejects(result, /encoder stopped/);
    await new Promise<void>((resolve) => setImmediate(resolve));
    await bridge.stopRecording();
    await failure;
  }
  assert.equal(disposed, 2);
});

test("a missing result path rejects with a useful error and disposes once", async () => {
  let disposed = 0;
  const bridge = createVideoRecorderBridge(async () => ({
    startRecording: async (finish) => {
      finish("");
    },
    stopRecording: async () => {},
    dispose: () => {
      disposed += 1;
    },
  }));
  await assert.rejects(bridge.recordAsync(), /no generó un archivo/);
  assert.equal(disposed, 1);
});
