import type { SkCanvas, SkImage } from "@shopify/react-native-skia";
import assert from "node:assert/strict";
import test from "node:test";

import { CAMERA_FILTERS, getFilterById } from "../src/constants/filters.ts";
import type {
  DrawPhotoFilterParams,
  FrameGeometry,
  ResolvedFilter,
} from "../src/types/filters.ts";
import { resolveFilter } from "../src/utils/filterSettings.ts";
import { getFrameGeometry } from "../src/utils/frameGeometry.ts";
import {
  hydrateWorkletExport,
  loadSkiaModule,
  Skia,
} from "./helpers/skiaTestLoader.ts";

const { exports: filterRenderer } = loadSkiaModule<{
  drawPhotoFilter: (params: DrawPhotoFilterParams) => void;
  drawParanormalOverlay: (
    canvas: SkCanvas,
    image: SkImage,
    width: number,
    height: number,
  ) => void;
}>(new URL("../src/services/filterRenderer.ts", import.meta.url));

const { drawPhotoFilter, drawParanormalOverlay } = filterRenderer;

function fixture(width: number, height: number): SkImage {
  const surface = Skia.Surface.Make(width, height);
  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  const quadrants: readonly [number, number, string][] = [
    [0, 0, "#d83271"],
    [width / 2, 0, "#267d53"],
    [0, height / 2, "#334bad"],
    [width / 2, height / 2, "#e8c789"],
  ];
  for (const [x, y, color] of quadrants) {
    paint.setColor(Skia.Color(color));
    canvas.drawRect(Skia.XYWHRect(x, y, width / 2, height / 2), paint);
  }
  const image = surface.makeImageSnapshot();
  paint.dispose();
  surface.dispose();
  return image;
}

const sensor = fixture(80, 60);
function render(
  filter: ResolvedFilter,
  geometry: FrameGeometry | null = null,
  image: SkImage = sensor,
  overlay: boolean = false,
): SkImage {
  const width = geometry?.width ?? image.width();
  const height = geometry?.height ?? image.height();
  const surface = Skia.Surface.Make(width, height);
  drawPhotoFilter({
    canvas: surface.getCanvas(),
    skImage: image,
    srcRect: Skia.XYWHRect(0, 0, image.width(), image.height()),
    dstRect: Skia.XYWHRect(0, 0, width, height),
    outW: width,
    outH: height,
    filter,
    source: geometry,
  });
  if (overlay)
    drawParanormalOverlay(surface.getCanvas(), sensor, width, height);
  const result = surface.makeImageSnapshot();
  surface.dispose();
  return result;
}

test("live sensor processing matches saved-photo processing in every orientation and intensity", () => {
  for (const orientation of ["up", "down", "left", "right"]) {
    for (const mirrored of [false, true]) {
      const geometry = getFrameGeometry(80, 60, orientation, mirrored);
      const upright = render(
        resolveFilter(getFilterById("original")),
        geometry,
      );
      for (const preset of CAMERA_FILTERS) {
        for (const intensity of [0, 0.35, 1]) {
          const filter = resolveFilter(preset, intensity);
          const live = render(
            filter,
            geometry,
            sensor,
            preset.id !== "original",
          );
          const saved = render(filter, null, upright, preset.id !== "original");
          assert.deepEqual(
            live.readPixels(),
            saved.readPixels(),
            `${preset.id}/${intensity}/${orientation}/${mirrored}`,
          );
          live.dispose();
          saved.dispose();
        }
      }
      upright.dispose();
    }
  }
});

test("NOIR is grayscale on actual pixels, zero intensity restores the source", () => {
  const noir = render(resolveFilter(getFilterById("noir")));
  const pixels = noir.readPixels()!;
  for (let i = 0; i < pixels.length; i += 4) {
    assert.equal(pixels[i], pixels[i + 1]);
    assert.equal(pixels[i + 1], pixels[i + 2]);
  }
  noir.dispose();
  for (const preset of CAMERA_FILTERS) {
    const zero = render(resolveFilter(preset, 0));
    assert.deepEqual(zero.readPixels(), sensor.readPixels(), preset.id);
    zero.dispose();
  }
});

test("drawPhotoFilter cleans up safely when custom render hooks throw", () => {
  const surface = Skia.Surface.Make(80, 60);
  const srcRect = Skia.XYWHRect(0, 0, 80, 60);
  const dstRect = Skia.XYWHRect(0, 0, 80, 60);
  try {
    assert.throws(
      () =>
        drawPhotoFilter({
          canvas: surface.getCanvas(),
          skImage: sensor,
          srcRect,
          dstRect,
          outW: 80,
          outH: 60,
          filter: resolveFilter(getFilterById("vhs"), 1),
          onAfterBaseImage: () => {
            throw new Error("simulated overlay error");
          },
        }),
      /simulated overlay error/,
    );
    drawPhotoFilter({
      canvas: surface.getCanvas(),
      skImage: sensor,
      srcRect,
      dstRect,
      outW: 80,
      outH: 60,
      filter: resolveFilter(getFilterById("abismo"), 0.8),
    });
  } finally {
    srcRect.dispose();
    dstRect.dispose();
    surface.dispose();
  }
});

test("worklet-compiled drawPhotoFilter and drawParanormalOverlay run cleanly in isolated runtime", () => {
  const { exports: workletMod, localModules } = loadSkiaModule<{
    drawPhotoFilter: (params: DrawPhotoFilterParams) => void;
    drawParanormalOverlay: (
      canvas: SkCanvas,
      image: SkImage,
      width: number,
      height: number,
    ) => void;
  }>(new URL("../src/services/filterRenderer.ts", import.meta.url), {
    worklet: true,
  });

  const workletFilter = hydrateWorkletExport(
    workletMod.drawPhotoFilter,
    localModules,
  );
  const workletOverlay = hydrateWorkletExport(
    workletMod.drawParanormalOverlay,
    localModules,
  );

  const surface = Skia.Surface.Make(80, 60);
  const srcRect = Skia.XYWHRect(0, 0, 80, 60);
  const dstRect = Skia.XYWHRect(0, 0, 80, 60);
  try {
    workletFilter({
      canvas: surface.getCanvas(),
      skImage: sensor,
      srcRect,
      dstRect,
      outW: 80,
      outH: 60,
      filter: resolveFilter(getFilterById("vhs"), 0.9),
    });
    workletOverlay(surface.getCanvas(), sensor, 80, 60);
  } finally {
    srcRect.dispose();
    dstRect.dispose();
    surface.dispose();
  }
});

test.after(() => sensor.dispose());
