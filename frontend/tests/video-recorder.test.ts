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
