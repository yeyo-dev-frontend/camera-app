import assert from "node:assert/strict";
import test from "node:test";
import { createCameraReadyGate } from "../src/services/camera/cameraReadyGate.ts";

test("readiness resolves all waiting captures and can reset for another session", async () => {
  const gate = createCameraReadyGate();
  const first = gate.wait();
  const second = gate.wait();
  gate.setReady(true);
  await Promise.all([first, second, gate.wait()]);
  gate.setReady(false);
  let resolved = false;
  const next = gate.wait().then(() => {
    resolved = true;
  });
  await Promise.resolve();
  assert.equal(resolved, false);
  gate.setReady(true);
  await next;
});

test("closing session rejects all waiters and permits later effect setup", async () => {
  const gate = createCameraReadyGate();
  const first = assert.rejects(gate.wait(), /sesión/);
  const second = assert.rejects(gate.wait(), /sesión/);
  gate.cancel();
  await Promise.all([first, second]);
  const next = gate.wait();
  gate.setReady(true);
  await next;
});

test("unresponsive camera times out without polling", async () => {
  const gate = createCameraReadyGate(10);
  await assert.rejects(gate.wait(), /todavía no está lista/);
  gate.setReady(true);
  await gate.wait();
});
