import type { SkImage } from "@shopify/react-native-skia";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const CanvasKit = await require("canvaskit-wasm")();
const {
  JsiSkApi,
} = require("@shopify/react-native-skia/lib/commonjs/skia/web/JsiSkia");
const skiaTypes = require("@shopify/react-native-skia/lib/commonjs/skia/types");

export const Skia = JsiSkApi(CanvasKit);
export const ImageFormat = skiaTypes.ImageFormat;

function resolveLocalModulePath(fromFile: string, specifier: string): string {
  const base = resolve(dirname(fromFile), specifier);
  const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}.js`];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(
    `Unable to resolve local Skia test import "${specifier}" from "${fromFile}"`,
  );
}

export interface LoadSkiaModuleOptions {
  readonly worklet?: boolean;
}

export function loadSkiaModule<T>(
  moduleUrl: URL,
  options: LoadSkiaModuleOptions = {},
): { readonly exports: T; readonly localModules: WeakSet<object> } {
  const entryPath = fileURLToPath(moduleUrl);
  const cache = new Map<string, Record<string, unknown>>();
  const localModules = new WeakSet<object>();

  const plugins = options.worklet
    ? [
        require.resolve("@babel/plugin-transform-typescript"),
        require.resolve("react-native-worklets/plugin"),
        require.resolve("@babel/plugin-transform-modules-commonjs"),
      ]
    : [
        require.resolve("@babel/plugin-transform-typescript"),
        require.resolve("@babel/plugin-transform-modules-commonjs"),
      ];

  function loadFile(absPath: string): Record<string, unknown> {
    const existing = cache.get(absPath);
    if (existing) return existing;

    const exportsObj: Record<string, unknown> = {};
    cache.set(absPath, exportsObj);
    localModules.add(exportsObj);

    const { code } = require("@babel/core").transformSync(
      readFileSync(absPath, "utf8"),
      {
        filename: absPath,
        configFile: false,
        babelrc: false,
        plugins,
      },
    );

    const localRequire = (specifier: string): unknown => {
      if (specifier === "@shopify/react-native-skia") {
        return { ...skiaTypes, Skia };
      }
      if (specifier.startsWith("./") || specifier.startsWith("../")) {
        return loadFile(resolveLocalModulePath(absPath, specifier));
      }
      return require(specifier);
    };

    new Function("require", "exports", code)(localRequire, exportsObj);
    return exportsObj;
  }

  return { exports: loadFile(entryPath) as T, localModules };
}

/**
 * Hydrates worklet __initData.code recursively inside isolated Function scopes
 * (mirroring Hermes worklet execution where module imports only exist inside
 * this.__closure, never in parameter default scope or outer lexical scope).
 */
export function hydrateWorkletExport<T>(
  value: T,
  localModules: WeakSet<object>,
): T {
  const hydrated = new WeakMap<object, unknown>();

  function hydrate(entry: unknown): unknown {
    if (
      typeof entry !== "function" &&
      (typeof entry !== "object" || entry === null)
    ) {
      return entry;
    }
    if (hydrated.has(entry as object)) return hydrated.get(entry as object);

    if (typeof entry === "function") {
      const fn = entry as ((...args: unknown[]) => unknown) & {
        __initData?: { code?: string };
        __closure?: unknown[];
      };
      if (fn.__initData?.code) {
        const compiled = new Function(`return ${fn.__initData.code}`)();
        const ctx: { __closure: unknown[] } = { __closure: [] };
        const wrapped = function (...args: unknown[]) {
          return compiled.apply(ctx, args);
        };
        hydrated.set(fn, wrapped);
        ctx.__closure = (fn.__closure ?? []).map(hydrate);
        return wrapped;
      }
      return entry;
    }

    if (typeof entry === "object" && localModules.has(entry as object)) {
      const cloned: Record<string, unknown> = {};
      hydrated.set(entry as object, cloned);
      for (const [k, v] of Object.entries(entry as Record<string, unknown>)) {
        cloned[k] = hydrate(v);
      }
      return cloned;
    }

    return entry;
  }

  return hydrate(value) as T;
}

export function loadAssetSkImage(assetUrl: URL): SkImage {
  const buf = readFileSync(assetUrl);
  const data = Skia.Data.fromBytes(new Uint8Array(buf));
  const img = Skia.Image.MakeImageFromEncoded(data);
  data.dispose();
  assert.ok(img, `Failed to decode ${assetUrl.pathname}`);
  return img;
}
