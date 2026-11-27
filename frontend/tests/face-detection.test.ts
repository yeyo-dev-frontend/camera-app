import type { SkCanvas, SkImage, SkShader } from "@shopify/react-native-skia";
import assert from "node:assert/strict";
import test from "node:test";

import {
  detectFaceInRgba,
  normalizeMlKitFace,
  smoothFaceLandmarks,
  type DetectedFaceLandmarks,
  type FaceEffectMode,
  type FaceEffectRenderOptions,
  type FaceHorrorTextures,
  type MlKitFaceLike,
} from "../src/services/face-detection/faceDetectorWorklet.ts";
import type { FrameGeometry } from "../src/types/filters.ts";
import {
  hydrateWorkletExport,
  loadAssetSkImage,
  loadSkiaModule,
  Skia,
} from "./helpers/skiaTestLoader.ts";

const { exports: rendererModule } = loadSkiaModule<{
  drawFaceHorrorEffect: (
    canvas: SkCanvas,
    face: DetectedFaceLandmarks | null | undefined,
    mode: FaceEffectMode,
    outW: number,
    outH: number,
    options?: FaceEffectRenderOptions,
  ) => void;
}>(
  new URL(
    "../src/services/face-detection/faceHorrorRenderer.ts",
    import.meta.url,
  ),
);

const { exports: shaderModule } = loadSkiaModule<{
  getHorrorFaceWarpEffect: () => unknown;
  createHorrorWarpShader: (
    skImage: SkImage,
    srcW: number,
    srcH: number,
    outW: number,
    outH: number,
    source: FrameGeometry | null,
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

const { drawFaceHorrorEffect } = rendererModule;
const { createHorrorWarpShader, getHorrorFaceWarpEffect } = shaderModule;

function createSampleMlKitFace(): MlKitFaceLike {
  return {
    frameWidth: 720,
    frameHeight: 1280,
    rollAngle: 4,
    bounds: { x: 180, y: 280, width: 360, height: 480 },
    leftEyeOpenProbability: 0.92,
    rightEyeOpenProbability: 0.9,
    smilingProbability: 0.25,
    landmarks: {
      LEFT_EYE: { x: 430, y: 460 },
      RIGHT_EYE: { x: 290, y: 460 },
      MOUTH_LEFT: { x: 410, y: 630 },
      MOUTH_RIGHT: { x: 310, y: 630 },
      MOUTH_BOTTOM: { x: 360, y: 660 },
    },
    contours: {
      LEFT_EYE: [
        { x: 405, y: 460 },
        { x: 430, y: 448 },
        { x: 455, y: 460 },
        { x: 430, y: 472 },
      ],
      RIGHT_EYE: [
        { x: 265, y: 460 },
        { x: 290, y: 448 },
        { x: 315, y: 460 },
        { x: 290, y: 472 },
      ],
      UPPER_LIP_BOTTOM: [
        { x: 310, y: 625 },
        { x: 360, y: 618 },
        { x: 410, y: 625 },
      ],
      LOWER_LIP_TOP: [
        { x: 410, y: 625 },
        { x: 360, y: 668 },
        { x: 310, y: 625 },
      ],
    },
  };
}

test("normalizeMlKitFace maps bounds, screen-ordered eyes, contours, and mouth openness", () => {
  const raw = createSampleMlKitFace();
  const face = normalizeMlKitFace(raw, { mirrorX: false });
  assert.ok(face);
  assert.ok(
    face.leftEye.x < face.rightEye.x,
    "Eyes must be ordered left-to-right",
  );
  assert.ok(Math.abs(face.bounds.x - 0.25) < 1e-4);
  assert.ok(Math.abs(face.bounds.width - 0.5) < 1e-4);
  assert.equal(face.eyesClosed, false);
  assert.ok(
    face.mouth.openness > 0.35,
    `Expected open mouth, got ${face.mouth.openness}`,
  );
  assert.equal(face.leftEyeContour?.length, 4);
  assert.equal(face.rightEyeContour?.length, 4);
  assert.equal(face.mouthInnerContour?.length, 6);
});

test("normalizeMlKitFace flips X cleanly when mirrorX is enabled for front camera", () => {
  const raw: MlKitFaceLike = {
    ...createSampleMlKitFace(),
    bounds: { x: 72, y: 280, width: 216, height: 400 },
    leftEyeOpenProbability: 0.1,
    rightEyeOpenProbability: 0.12,
  };
  const mirrored = normalizeMlKitFace(raw, { mirrorX: true });
  assert.ok(mirrored);
  assert.ok(Math.abs(mirrored.bounds.x - 0.6) < 1e-4);
  assert.ok(mirrored.leftEye.x < mirrored.rightEye.x);
  assert.equal(mirrored.eyesClosed, true);
});

test("smoothFaceLandmarks smoothly interpolates points and contours", () => {
  const base = normalizeMlKitFace(createSampleMlKitFace());
  assert.ok(base);
  const shifted: DetectedFaceLandmarks = {
    ...base,
    leftEye: { x: base.leftEye.x + 0.1, y: base.leftEye.y + 0.1 },
    leftEyeContour: base.leftEyeContour?.map((p) => ({
      x: p.x + 0.1,
      y: p.y,
    })),
  };
  const smoothed = smoothFaceLandmarks(base, shifted, 0.5);
  assert.ok(smoothed);
  assert.ok(Math.abs(smoothed.leftEye.x - (base.leftEye.x + 0.05)) < 1e-6);
  assert.ok(
    Math.abs(
      (smoothed.leftEyeContour?.[0].x ?? 0) -
        ((base.leftEyeContour?.[0].x ?? 0) + 0.05),
    ) < 1e-6,
  );
});

test("detectFaceInRgba rejects blank dark frames and flat warm walls", () => {
  const dark = new Uint8Array(80 * 80 * 4);
  assert.equal(detectFaceInRgba(dark, 80, 80), null);

  const wall = new Uint8Array(80 * 100 * 4);
  for (let i = 0; i < wall.length; i += 4) {
    wall[i] = 206;
    wall[i + 1] = 154;
    wall[i + 2] = 126;
    wall[i + 3] = 255;
  }
  assert.equal(detectFaceInRgba(wall, 80, 100), null);
});

test("SkSL horror warp shader compiles and composites SFX face textures across all modes", () => {
  assert.ok(
    getHorrorFaceWarpEffect(),
    "Expected SkSL RuntimeEffect to compile",
  );

  const width = 240;
  const height = 320;
  const face = normalizeMlKitFace(createSampleMlKitFace());
  assert.ok(face);

  const textures: FaceHorrorTextures = {
    possessed: loadAssetSkImage(
      new URL("../assets/horror-face-possessed.png", import.meta.url),
    ),
    smile: loadAssetSkImage(
      new URL("../assets/horror-face-smile.png", import.meta.url),
    ),
    wraith: loadAssetSkImage(
      new URL("../assets/horror-face-wraith.png", import.meta.url),
    ),
  };

  const srcSurface = Skia.Surface.Make(width, height);
  const sc = srcSurface.getCanvas();
  const sp = Skia.Paint();
  sp.setColor(Skia.Color("#161114"));
  sc.drawRect(Skia.XYWHRect(0, 0, width, height), sp);
  sp.setColor(Skia.Color("#d09b7e"));
  sc.drawOval(
    Skia.XYWHRect(width * 0.25, height * 0.2, width * 0.5, height * 0.45),
    sp,
  );
  sp.dispose();
  const baseImage = srcSurface.makeImageSnapshot();
  const basePixels = baseImage.readPixels()!;
  srcSurface.dispose();

  const modes: readonly FaceEffectMode[] = ["possessed", "smile", "wraith"];
  for (const mode of modes) {
    const surface = Skia.Surface.Make(width, height);
    const canvas = surface.getCanvas();
    const paint = Skia.Paint();

    const warpShader = createHorrorWarpShader(
      baseImage,
      width,
      height,
      width,
      height,
      null,
      face,
      mode,
      0.35,
    );
    assert.ok(warpShader, `Expected warp shader for ${mode}`);
    paint.setShader(warpShader);
    canvas.drawRect(Skia.XYWHRect(0, 0, width, height), paint);
    paint.setShader(null);
    warpShader.dispose();
    paint.dispose();

    drawFaceHorrorEffect(canvas, face, mode, width, height, {
      phase: 0.35,
      textures,
    });

    const outSnap = surface.makeImageSnapshot();
    const outPixels = outSnap.readPixels()!;
    let diffPixels = 0;
    for (let i = 0; i < outPixels.length; i += 4) {
      if (
        Math.abs(outPixels[i] - basePixels[i]) +
          Math.abs(outPixels[i + 1] - basePixels[i + 1]) +
          Math.abs(outPixels[i + 2] - basePixels[i + 2]) >
        18
      ) {
        diffPixels++;
      }
    }
    assert.ok(
      diffPixels > 1500,
      `Expected strong visible horror warp & makeup for ${mode}, got ${diffPixels} changed pixels`,
    );
    outSnap.dispose();
    surface.dispose();
  }

  baseImage.dispose();
  textures.possessed?.dispose();
  textures.smile?.dispose();
  textures.wraith?.dispose();
});

test("worklet-compiled drawFaceHorrorEffect runs without ReferenceError in isolated runtime (with and without contours)", () => {
  const { exports: workletMod, localModules } = loadSkiaModule<{
    drawFaceHorrorEffect: (
      canvas: SkCanvas,
      face: DetectedFaceLandmarks | null | undefined,
      mode: FaceEffectMode,
      outW: number,
      outH: number,
      options?: FaceEffectRenderOptions,
    ) => void;
  }>(
    new URL(
      "../src/services/face-detection/faceHorrorRenderer.ts",
      import.meta.url,
    ),
    { worklet: true },
  );

  const workletDraw = hydrateWorkletExport(
    workletMod.drawFaceHorrorEffect,
    localModules,
  );

  const fullFace = normalizeMlKitFace(createSampleMlKitFace());
  assert.ok(fullFace);
  const landmarksOnlyFace: DetectedFaceLandmarks = {
    ...fullFace,
    faceContour: undefined,
    leftEyeContour: undefined,
    rightEyeContour: undefined,
    mouthInnerContour: undefined,
    mouth: { ...fullFace.mouth, openness: 0.7 },
  };

  for (const face of [fullFace, landmarksOnlyFace]) {
    for (const mode of ["possessed", "smile", "wraith"] as const) {
      const surface = Skia.Surface.Make(160, 220);
      try {
        workletDraw(surface.getCanvas(), face, mode, 160, 220, { phase: 0.25 });
        workletDraw(surface.getCanvas(), face, mode, 160, 220);
      } finally {
        surface.dispose();
      }
    }
  }
});
