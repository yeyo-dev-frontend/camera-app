import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { code } = require("@babel/core").transformSync(
  readFileSync(
    new URL("../src/services/skia-photo/tempJpegFile.ts", import.meta.url),
    "utf8",
  ),
  {
    filename: "tempJpegFile.ts",
    configFile: false,
    babelrc: false,
    plugins: [
      "@babel/plugin-transform-typescript",
      "@babel/plugin-transform-modules-commonjs",
    ],
  },
);

function setup(writeFailure = false, createFailure = false) {
  const files: FakeFile[] = [];
  const diskError = new Error("disk full");
  class FakeFile {
    readonly uri: string;
    deleted = false;
    constructor(parent: string, name: string) {
      this.uri = `${parent}/${name}`;
      files.push(this);
    }
    create(options: { overwrite: boolean }) {
      assert.equal(options.overwrite, false);
      if (createFailure) throw diskError;
    }
    async write() {
      if (writeFailure) throw diskError;
    }
    delete() {
      this.deleted = true;
    }
  }
  const exported: {
    writeTempJpeg?: (bytes: Uint8Array, label: string) => Promise<string>;
  } = {};
  new Function("require", "exports", code)(
    () => ({ File: FakeFile, Paths: { cache: "file://cache" } }),
    exported,
  );
  return { write: exported.writeTempJpeg!, files, diskError };
}

test("simultaneous JPEG writes receive distinct safe names", async () => {
  const { write, files } = setup();
  const urls = await Promise.all([
    write(new Uint8Array([1]), "../../filter"),
    write(new Uint8Array([1]), "../../filter"),
  ]);
  assert.notEqual(urls[0], urls[1]);
  for (const uri of urls)
    assert.match(uri, /^file:\/\/cache\/[a-zA-Z0-9_-]+\.jpg$/);
  assert.ok(files.every((file) => !file.deleted));
});

test("failed write deletes its partial JPEG and preserves the original error", async () => {
  const { write, files, diskError } = setup(true);
  await assert.rejects(
    write(new Uint8Array([1]), "test"),
    (error) => error === diskError,
  );
  assert.equal(files[0].deleted, true);
});

test("failed creation never deletes a potentially pre-existing file", async () => {
  const { write, files, diskError } = setup(false, true);
  await assert.rejects(
    write(new Uint8Array([1]), "test"),
    (error) => error === diskError,
  );
  assert.equal(files[0].deleted, false);
});
