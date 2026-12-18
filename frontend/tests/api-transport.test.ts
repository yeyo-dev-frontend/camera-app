import assert from "node:assert/strict";
import test from "node:test";
import {
  createJsonTransport,
  requestJson,
} from "../src/services/api/jsonTransport.ts";
import { createSettingsSyncQueue } from "../src/services/api/settingsSyncQueue.ts";

test("HTTP errors are not replayed on the fallback server", async () => {
  let calls = 0;
  const request = createJsonTransport({
    baseUrl: "https://primary",
    fallbackUrl: "https://fallback",
    timeoutMs: 500,
    fetchImpl: async () => {
      calls++;
      return new Response("{}", { status: 400 });
    },
  });
  await assert.rejects(request("/settings"), /HTTP 400/);
  assert.equal(calls, 1);
});

test("network failure falls back; Headers and custom content type survive", async () => {
  const calls: string[] = [];
  const request = createJsonTransport({
    baseUrl: "https://primary",
    fallbackUrl: "https://fallback",
    timeoutMs: 500,
    fetchImpl: async (url, options) => {
      calls.push(String(url));
      const headers = new Headers(options?.headers);
      assert.equal(headers.get("X-Test"), "value");
      assert.equal(headers.get("Content-Type"), "application/custom+json");
      if (calls.length === 1) throw new TypeError("network down");
      return Response.json({ ok: true });
    },
  });
  assert.deepEqual(
    await request("/settings", {
      headers: new Headers({
        "X-Test": "value",
        "Content-Type": "application/custom+json",
      }),
    }),
    { ok: true },
  );
  assert.deepEqual(calls, [
    "https://primary/settings",
    "https://fallback/settings",
  ]);
});

test("caller cancellation aborts the pending request without a fallback", async () => {
  const caller = new AbortController();
  let calls = 0;
  const request = createJsonTransport({
    baseUrl: "https://primary",
    fallbackUrl: "https://fallback",
    timeoutMs: 500,
    fetchImpl: (_url, options) =>
      new Promise((_resolve, reject) => {
        calls++;
        options?.signal?.addEventListener("abort", () =>
          reject(new Error("cancelled")),
        );
      }),
  });
  const result = request("/settings", { signal: caller.signal });
  caller.abort();
  await assert.rejects(result, /cancelled/);
  assert.equal(calls, 1);
});

test("timeout aborts a stalled fetch", async () => {
  await assert.rejects(
    requestJson(
      "https://server",
      {},
      10,
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener("abort", () =>
            reject(new Error("timed out")),
          );
        }),
    ),
    /timed out/,
  );
});

test("settings writes serialize and merge pending fields with latest values", async () => {
  const calls: { zoom?: number; flash?: string }[] = [];
  let finish!: (value: string) => void;
  const enqueue = createSettingsSyncQueue<
    { zoom?: number; flash?: string },
    string
  >((patch) => {
    calls.push(patch);
    return new Promise((resolve) => {
      finish = resolve;
    });
  });
  const first = enqueue({ zoom: 1 });
  const second = enqueue({ zoom: 2 });
  const third = enqueue({ zoom: 3, flash: "on" });
  assert.deepEqual(calls, [{ zoom: 1 }]);
  finish("first");
  assert.equal(await first, "first");
  assert.deepEqual(calls, [{ zoom: 1 }, { zoom: 3, flash: "on" }]);
  finish("latest");
  assert.deepEqual(await Promise.all([second, third]), ["latest", "latest"]);
});

test("a rejected settings write does not stall subsequent writes", async () => {
  let attempts = 0;
  const enqueue = createSettingsSyncQueue(async (_patch: { zoom: number }) => {
    if (++attempts === 1) throw new Error("offline");
    return "saved";
  });
  const first = enqueue({ zoom: 1 });
  const second = enqueue({ zoom: 2 });
  assert.deepEqual(await Promise.all([first, second]), [null, "saved"]);
});

test("offline mode (no backend URL) rejects without touching the network", async () => {
  let calls = 0;
  const request = createJsonTransport({
    baseUrl: null,
    fallbackUrl: null,
    timeoutMs: 500,
    fetchImpl: async () => {
      calls++;
      return new Response("{}");
    },
  });
  await assert.rejects(request("/api/frequencies"), /offline mode/);
  assert.equal(calls, 0);
});
