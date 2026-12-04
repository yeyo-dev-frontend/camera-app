import type {
  SkCanvas,
  SkImage,
  SkPaint,
  SkRect,
  SkShader,
} from "@shopify/react-native-skia";
import assert from "node:assert/strict";
import test from "node:test";

import type {
  DetectedFaceLandmarks,
  FaceEffectMode,
} from "../src/types/faceDetection.ts";
import type { FrameGeometry } from "../src/types/filters.ts";
import { getFrameGeometry } from "../src/utils/frameGeometry.ts";
import { loadSkiaModule, Skia } from "./helpers/skiaTestLoader.ts";

const {
  exports: { drawOrientedImage },
} = loadSkiaModule<{
  drawOrientedImage: (
    canvas: SkCanvas,
    image: SkImage,
    src: SkRect,
    dst: SkRect,
    paint: SkPaint,
    geometry: FrameGeometry | null,
  ) => void;
}>(new URL("../src/services/skia-filters/drawBaseImage.ts", import.meta.url));

const {
  exports: { createHorrorWarpShader },
} = loadSkiaModule<{
  createHorrorWarpShader: (
    image: SkImage,
    sw: number,
    sh: number,
    ow: number,
    oh: number,
    geometry: FrameGeometry | null,
    face: DetectedFaceLandmarks,
    mode: FaceEffectMode,
    phase: number,
  ) => SkShader | null;
}>(
  new URL(
    "../src/services/face-detection/faceHorrorShader.ts",
    import.meta.url,
  ),
);

const face: DetectedFaceLandmarks = {
  bounds: { x: 0.2, y: 0.15, width: 0.6, height: 0.7 },
  leftEye: { x: 0.35, y: 0.35 },
  rightEye: { x: 0.65, y: 0.4 },
  mouth: { x: 0.5, y: 0.65, width: 0.25, openness: 0.7 },
  rollAngle: 0,
  eyesClosed: false,
  confidence: 1,
};

test("face warping matches an upright saved image across camera rotations and mirroring", () => {
  const fixtureSurface = Skia.Surface.Make(96, 64);
  const paint = Skia.Paint();
  const rect = Skia.XYWHRect(0, 0, 96, 64);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 96; x++) {
      paint.setColor(
        Skia.Color(`rgb(${x * 2},${y * 3},${((x + y) % 100) + 50})`),
      );
      rect.setXYWH(x, y, 1, 1);
      fixtureSurface.getCanvas().drawRect(rect, paint);
    }
  }
  const source = fixtureSurface.makeImageSnapshot();
  fixtureSurface.dispose();
  try {
    for (const orientation of ["up", "right", "down", "left"]) {
      for (const mirrored of [false, true]) {
        const geo = getFrameGeometry(96, 64, orientation, mirrored);
        const srcRect = Skia.XYWHRect(0, 0, 96, 64);
        const dstRect = Skia.XYWHRect(0, 0, geo.width, geo.height);
        const uprightSurface = Skia.Surface.Make(geo.width, geo.height);
        drawOrientedImage(
          uprightSurface.getCanvas(),
          source,
          srcRect,
          dstRect,
          paint,
          geo,
        );
        const upright = uprightSurface.makeImageSnapshot();
        uprightSurface.dispose();
        for (const mode of ["possessed", "smile", "wraith"] as const) {
          const render = (image: SkImage, geometry: FrameGeometry | null) => {
            const surface = Skia.Surface.Make(geo.width, geo.height);
            const shader = createHorrorWarpShader(
              image,
              image.width(),
              image.height(),
              geo.width,
              geo.height,
              geometry,
              face,
              mode,
              0.35,
            );
            assert.ok(shader);
            paint.setShader(shader);
            surface.getCanvas().drawRect(dstRect, paint);
            paint.setShader(null);
            shader.dispose();
            const snapshot = surface.makeImageSnapshot();
            const pixels = snapshot.readPixels()!;
            snapshot.dispose();
            surface.dispose();
            return pixels;
          };
          const live = render(source, geo);
          const saved = render(upright, null);
          let maxDelta = 0;
          for (let i = 0; i < live.length; i++)
            maxDelta = Math.max(maxDelta, Math.abs(live[i] - saved[i]));
          assert.ok(
            maxDelta <= 2,
            `${orientation}/${mirrored}/${mode}: max delta ${maxDelta}`,
          );
        }
        upright.dispose();
        srcRect.dispose();
        dstRect.dispose();
      }
    }
  } finally {
    source.dispose();
    paint.dispose();
    rect.dispose();
  }
});
