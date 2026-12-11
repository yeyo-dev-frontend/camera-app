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

test("face geometry uses physical pixel distances on portrait and rotated images", () => {
  const raw: MlKitFaceLike = {
    frameWidth: 600,
    frameHeight: 1000,
    rollAngle: 0,
    bounds: { x: 100, y: 100, width: 400, height: 600 },
    landmarks: {
      LEFT_EYE: { x: 200, y: 200 },
      RIGHT_EYE: { x: 300, y: 300 },
      MOUTH_LEFT: { x: 180, y: 400 },
      MOUTH_RIGHT: { x: 300, y: 560 },
    },
  };
  for (const rotation of [0, 90, -90, 180] as const) {
    const result = normalizeMlKitFace(raw, { rotation });
    assert.ok(result);
    assert.ok(Math.abs(Math.abs(result.rollAngle) - 45) < 1e-6);
    const outputWidth = Math.abs(rotation) === 90 ? 1000 : 600;
    assert.ok(Math.abs(result.mouth.width * outputWidth - 200) < 1e-6);
  }
});

test("invalid native geometry is rejected or falls back without poisoning shaders", () => {
  const raw = createSampleMlKitFace();
  for (const bad of [NaN, Infinity, -Infinity]) {
    assert.equal(
      normalizeMlKitFace({ ...raw, bounds: { ...raw.bounds, x: bad } }),
      null,
    );
    const face = normalizeMlKitFace({
      ...raw,
      contours: {
        LEFT_EYE: [
          { x: bad, y: 1 },
          { x: 1, y: 1 },
          { x: 2, y: 2 },
        ],
      },
      landmarks: {
        LEFT_EYE: { x: bad, y: 1 },
        RIGHT_EYE: { x: 300, y: 400 },
        MOUTH_LEFT: { x: bad, y: 1 },
      },
    });
    assert.ok(face);
    assert.ok(Number.isFinite(face.leftEye.x));
    assert.ok(Number.isFinite(face.rollAngle));
    assert.ok(Number.isFinite(face.mouth.x));
    assert.equal(face.leftEyeContour, undefined);
  }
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

test("failed face texture and eye rendering always restore the canvas transform", () => {
  const {
    exports: { drawAlignedMultiplyTexture, TEXTURE_ANCHORS },
  } = loadSkiaModule<
    typeof import("../src/services/face-detection/faceTextureCompositor.ts")
  >(
    new URL(
      "../src/services/face-detection/faceTextureCompositor.ts",
      import.meta.url,
    ),
  );
  const {
    exports: { drawAlmondEyeFill },
  } = loadSkiaModule<
    typeof import("../src/services/face-detection/faceFeaturePrimitives.ts")
  >(
    new URL(
      "../src/services/face-detection/faceFeaturePrimitives.ts",
      import.meta.url,
    ),
  );
  let saves = 0;
  const fail = () => {
    throw new Error("draw failure");
  };
  const canvas = {
    save: () => {
      saves++;
    },
    restore: () => {
      saves--;
    },
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    drawOval: fail,
    drawImageRectOptions: fail,
  } as unknown as SkCanvas;
  const paint = Skia.Paint();
  const rect = Skia.XYWHRect(0, 0, 1, 1);
  const image = { width: () => 512, height: () => 512 } as unknown as SkImage;
  try {
    const possessedAnchor = TEXTURE_ANCHORS.possessed;
    assert.ok(possessedAnchor);
    assert.throws(
      () =>
        drawAlignedMultiplyTexture(
          canvas,
          paint,
          image,
          possessedAnchor,
          20,
          20,
          50,
          25,
          35,
          55,
        ),
      /draw failure/,
    );
    assert.equal(saves, 0);
    assert.throws(
      () =>
        drawAlmondEyeFill(canvas, paint, rect, 20, 20, 15, 10, 10, "black", 0),
      /draw failure/,
    );
    assert.equal(saves, 0);
  } finally {
    rect.dispose();
    paint.dispose();
  }
});

test("face motion extrapolation keeps the mask on a moving face and stays bounded", async () => {
  const {
    estimateFaceMotion,
    extrapolateFace,
    resolveDetectionAlpha,
    STILL_FACE_MOTION,
  } = await import("../src/services/face-detection/faceLandmarkSmoother.ts");
  const base = normalizeMlKitFace(createSampleMlKitFace());
  assert.ok(base);
  const moved: DetectedFaceLandmarks = {
    ...base,
    bounds: { ...base.bounds, x: base.bounds.x + 0.05 },
    leftEye: { ...base.leftEye, x: base.leftEye.x + 0.05 },
    rightEye: { ...base.rightEye, x: base.rightEye.x + 0.05 },
    mouth: { ...base.mouth, x: base.mouth.x + 0.05 },
  };
  // 0.05 in 100 ms → ~0.0005 per ms, blended 60 % with a still history.
  const motion = estimateFaceMotion(base, moved, 100, STILL_FACE_MOTION);
  assert.ok(Math.abs(motion.vx - 0.0003) < 1e-9);
  assert.equal(motion.vy, 0);

  const ahead = extrapolateFace(moved, motion, 50);
  assert.ok(Math.abs(ahead.leftEye.x - (moved.leftEye.x + 0.015)) < 1e-9);
  assert.ok(Math.abs(ahead.mouth.x - (moved.mouth.x + 0.015)) < 1e-9);
  assert.equal(ahead.leftEye.y, moved.leftEye.y);

  // Extrapolation is capped, and a still face is returned untouched.
  const far = extrapolateFace(moved, motion, 10_000);
  assert.ok(far.leftEye.x - moved.leftEye.x <= 0.0003 * 110 + 1e-9);
  assert.equal(extrapolateFace(moved, STILL_FACE_MOTION, 80), moved);
  // Long gaps between detections never produce a velocity.
  assert.deepEqual(
    estimateFaceMotion(base, moved, 900, STILL_FACE_MOTION),
    STILL_FACE_MOTION,
  );

  // Still faces blend gently, fast ones almost snap, first detection snaps.
  assert.equal(resolveDetectionAlpha(null, base), 1);
  assert.equal(resolveDetectionAlpha(base, base), 0.45);
  const jump = { ...base, bounds: { ...base.bounds, x: base.bounds.x + 0.2 } };
  assert.equal(resolveDetectionAlpha(base, jump), 0.9);
});

test("every mask (including demon, skull and faceless) warps and draws on a face", async () => {
  const { loadSkiaModule, Skia } = await import("./helpers/skiaTestLoader.ts");
  const renderer = loadSkiaModule<{
    drawFaceHorrorEffect: (...args: unknown[]) => void;
  }>(
    new URL(
      "../src/services/face-detection/faceHorrorRenderer.ts",
      import.meta.url,
    ),
  ).exports;
  const shader = loadSkiaModule<{
    drawHorrorWarpedBaseImage: (...args: unknown[]) => boolean;
  }>(
    new URL(
      "../src/services/face-detection/faceHorrorShader.ts",
      import.meta.url,
    ),
  ).exports;
  const { FACE_EFFECT_OPTIONS, getFaceEffectLabel } =
    await import("../src/utils/faceEffectLabels.ts");
  const face = normalizeMlKitFace(createSampleMlKitFace());
  assert.ok(face);
  const W = 120;
  const H = 160;
  const src = Skia.Surface.Make(W, H)!;
  const p = Skia.Paint();
  p.setColor(Skia.Color("#b08870"));
  src.getCanvas().drawRect(Skia.XYWHRect(0, 0, W, H), p);
  const image = src.makeImageSnapshot();
  const modes = FACE_EFFECT_OPTIONS.map((o) => o.mode).filter(
    (m) => m !== "off",
  );
  assert.deepEqual(modes, [
    "possessed",
    "smile",
    "wraith",
    "demon",
    "skull",
    "faceless",
  ]);
  for (const mode of modes) {
    assert.ok(getFaceEffectLabel(mode), `label for ${mode}`);
    const out = Skia.Surface.Make(W, H)!;
    const canvas = out.getCanvas();
    const drawn = shader.drawHorrorWarpedBaseImage(
      canvas,
      Skia.Paint(),
      Skia.XYWHRect(0, 0, W, H),
      image,
      W,
      H,
      W,
      H,
      null,
      face,
      mode,
      0.3,
    );
    assert.equal(drawn, true, `warp for ${mode}`);
    renderer.drawFaceHorrorEffect(canvas, face, mode, W, H, {
      phase: 0.3,
      textures: null,
    });
  }
});

test("face outline profile follows the detected contour", async () => {
  const { loadSkiaModule } = await import("./helpers/skiaTestLoader.ts");
  const { computeFaceOutlineProfile, FACE_OUTLINE_SAMPLES } = loadSkiaModule<{
    computeFaceOutlineProfile: (
      c: { x: number; y: number }[] | undefined,
      w: number,
      h: number,
    ) => { cx: number; cy: number; radii: number[] } | null;
    FACE_OUTLINE_SAMPLES: number;
  }>(
    new URL(
      "../src/services/face-detection/faceHorrorShader.ts",
      import.meta.url,
    ),
  ).exports;
  const circle = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    return { x: 0.5 + Math.cos(a) * 0.2, y: 0.5 + Math.sin(a) * 0.2 };
  });
  const profile = computeFaceOutlineProfile(circle, 100, 100);
  assert.ok(profile);
  assert.equal(profile.radii.length, FACE_OUTLINE_SAMPLES);
  assert.ok(Math.abs(profile.cx - 50) < 0.5 && Math.abs(profile.cy - 50) < 0.5);
  for (const r of profile.radii) assert.ok(r > 19 && r <= 20.01, `radius ${r}`);
  assert.equal(computeFaceOutlineProfile(undefined, 100, 100), null);
});
