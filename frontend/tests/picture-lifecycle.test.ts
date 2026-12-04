import assert from "node:assert/strict";
import test from "node:test";

import {
  createPictureLifecycleController,
  type DisposableResource,
} from "../src/hooks/camera-filters/pictureLifecycle.ts";

interface FakePicture extends DisposableResource {
  readonly id: string;
  disposeCount: number;
}

function makePicture(id: string, throwOnDispose = false): FakePicture {
  const pic: FakePicture = {
    id,
    disposeCount: 0,
    dispose() {
      pic.disposeCount += 1;
      if (throwOnDispose) throw new Error("already disposed natively");
    },
  };
  return pic;
}

test("retains a ring of recent SkPictures before disposing to prevent UI-thread races", () => {
  const empty = makePicture("empty");
  let current: FakePicture = empty;
  const scheduled: { fn: () => void; delay: number }[] = [];

  const controller = createPictureLifecycleController<FakePicture>({
    empty,
    getCurrent: () => current,
    setCurrent: (next) => {
      current = next;
    },
    ringSize: 3,
    unmountDelayMs: 250,
    scheduleTimer: (fn, delay) => {
      scheduled.push({ fn, delay });
      return scheduled.length as unknown as ReturnType<typeof setTimeout>;
    },
    cancelTimer: () => {},
  });

  const frames = Array.from({ length: 10 }, (_, idx) => makePicture(`f${idx}`));
  for (const frame of frames) {
    controller.present(frame);
  }

  assert.equal(current, frames[9]);
  // Last 3 retired frames (f6, f7, f8) and active frame (f9) must remain alive.
  for (let i = 6; i <= 9; i++) {
    assert.equal(frames[i].disposeCount, 0, `f${i} must not be disposed early`);
  }
  // Older frames (f0..f5) must be disposed exactly once.
  for (let i = 0; i <= 5; i++) {
    assert.equal(frames[i].disposeCount, 1, `f${i} should be disposed once`);
  }
  assert.equal(empty.disposeCount, 0);
  assert.equal(controller.activeCount(), 3);
});

test("unmount swaps to empty synchronously and defers disposing active/queued pictures", () => {
  const empty = makePicture("empty");
  let current: FakePicture = empty;
  const timers: { fn: () => void; delay: number }[] = [];

  const controller = createPictureLifecycleController<FakePicture>({
    empty,
    getCurrent: () => current,
    setCurrent: (next) => {
      current = next;
    },
    ringSize: 3,
    unmountDelayMs: 300,
    scheduleTimer: (fn, delay) => {
      timers.push({ fn, delay });
      return timers.length as unknown as ReturnType<typeof setTimeout>;
    },
    cancelTimer: () => {},
  });

  const f1 = makePicture("f1");
  const f2 = makePicture("f2");
  controller.present(f1);
  controller.present(f2);
  assert.equal(current, f2);

  controller.unmount();
  // Immediately after unmount, SharedValue points to empty, and nothing is disposed yet.
  assert.equal(current, empty);
  assert.equal(f1.disposeCount, 0);
  assert.equal(f2.disposeCount, 0);
  assert.equal(empty.disposeCount, 0);
  assert.equal(timers.length, 1);
  assert.equal(timers[0].delay, 300);

  // Late frame arriving after unmount is disposed immediately.
  const late = makePicture("late");
  controller.present(late);
  assert.equal(late.disposeCount, 1);
  assert.equal(current, empty);

  // Once the UI drain timer fires, all remaining resources are disposed once.
  timers[0].fn();
  assert.equal(f1.disposeCount, 1);
  assert.equal(f2.disposeCount, 1);
  assert.equal(empty.disposeCount, 1);
});

test("tolerates native dispose errors without crashing the camera loop", () => {
  const empty = makePicture("empty");
  let current: FakePicture = empty;
  const controller = createPictureLifecycleController<FakePicture>({
    empty,
    getCurrent: () => current,
    setCurrent: (next) => {
      current = next;
    },
    ringSize: 2,
  });

  const faulty = makePicture("faulty", true);
  controller.present(faulty);
  controller.present(makePicture("ok1"));
  controller.present(makePicture("ok2"));
  assert.doesNotThrow(() => controller.present(makePicture("ok3")));
  assert.equal(faulty.disposeCount, 1);
});

test("effect setup after cleanup reactivates preview and cancels disposal", () => {
  const empty = makePicture("empty");
  let current = empty;
  let cleanup: (() => void) | undefined;
  let cancellations = 0;
  const controller = createPictureLifecycleController({
    empty,
    getCurrent: () => current,
    setCurrent: (next) => {
      current = next;
    },
    scheduleTimer: (fn) => {
      cleanup = fn;
      return 1 as unknown as ReturnType<typeof setTimeout>;
    },
    cancelTimer: () => {
      cancellations++;
    },
  });
  controller.mount();
  controller.present(makePicture("first"));
  controller.unmount();
  controller.mount();
  assert.equal(cancellations, 1);
  // A timer already queued on the event loop must also be harmless.
  cleanup?.();
  const next = makePicture("next");
  controller.present(next);
  assert.equal(current, next);
  assert.equal(next.disposeCount, 0);
  assert.equal(empty.disposeCount, 0);
});
