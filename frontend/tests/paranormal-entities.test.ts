import type { SkCanvas, SkImage } from "@shopify/react-native-skia";
import assert from "node:assert/strict";
import test from "node:test";

import {
  analyzeCaptureLocally,
  calibratePresetForPhase,
  resolveParanormalPhase,
  resolveThreatLevel,
} from "../src/services/paranormal/localSpectralAnalyzer.ts";
import {
  classifyShotFraming,
  pickParanormalEntityPlacement,
} from "../src/services/paranormal-entities/entityPlacementEngine.ts";
import type { DetectedFaceLandmarks } from "../src/types/faceDetection.ts";
import type {
  ParanormalEntityId,
  ParanormalEntityPlacement,
  SceneLuminanceMap,
} from "../src/types/paranormalEntity.ts";
import {
  loadAssetSkImage,
  loadSkiaModule,
  Skia,
} from "./helpers/skiaTestLoader.ts";

const { exports: luminanceMod } = loadSkiaModule<{
  analyzeSceneLuminance: (
    img: SkImage,
    flipHorizontal?: boolean,
  ) => SceneLuminanceMap;
}>(
  new URL(
    "../src/services/paranormal-entities/sceneLuminanceAnalyzer.ts",
    import.meta.url,
  ),
);

const { exports: entityDrawMod } = loadSkiaModule<{
  drawParanormalEntity: (
    canvas: SkCanvas,
    entityImage: SkImage | null | undefined,
    placement: ParanormalEntityPlacement,
  ) => void;
}>(
  new URL(
    "../src/services/paranormal-entities/drawParanormalEntity.ts",
    import.meta.url,
  ),
);

function makeFace(
  x: number,
  y: number,
  width: number,
  height: number,
): DetectedFaceLandmarks {
  const cx = x + width * 0.5;
  const cy = y + height * 0.5;
  return {
    bounds: { x, y, width, height },
    leftEye: { x: cx - width * 0.2, y: cy - height * 0.14 },
    rightEye: { x: cx + width * 0.2, y: cy - height * 0.14 },
    mouth: {
      x: cx,
      y: cy + height * 0.25,
      width: width * 0.36,
      openness: 0.2,
    },
    rollAngle: 0,
    eyesClosed: false,
    confidence: 1,
  };
}

const NEUTRAL_LUM: SceneLuminanceMap = {
  leftDarkness: 0.5,
  rightDarkness: 0.5,
  topDarkness: 0.5,
  overallBrightness: 0.5,
  darkestX: 0.2,
  darkestY: 0.45,
};

test("classifyShotFraming distinguishes selfie, portrait, panoramic, and scene shots", () => {
  assert.equal(
    classifyShotFraming(1080, 1440, makeFace(0.32, 0.26, 0.36, 0.34)),
    "selfie",
  );
  assert.equal(
    classifyShotFraming(1080, 1440, makeFace(0.42, 0.18, 0.14, 0.16)),
    "portrait",
  );
  assert.equal(classifyShotFraming(1600, 900, null), "panoramic");
  assert.equal(classifyShotFraming(1080, 1440, null), "scene");
});

test("pickParanormalEntityPlacement avoids face center, prefers open darker side, and varies across seeds on original photos", () => {
  const offsetFace = makeFace(0.54, 0.24, 0.34, 0.34); // right-heavy selfie -> open left side
  const seenEntities = new Set<ParanormalEntityId>();

  for (let seed = 0; seed < 12; seed += 1) {
    const placement = pickParanormalEntityPlacement({
      width: 1080,
      height: 1440,
      face: offsetFace,
      luminance: NEUTRAL_LUM,
      seed,
      filterId: "original",
    });
    seenEntities.add(placement.entityId);
    assert.equal(placement.shotFraming, "selfie");
    assert.ok(placement.opacity >= 0.42 && placement.opacity <= 0.78);

    // Side-anchored entities must choose the wide open left space
    if (placement.side !== "top") {
      assert.equal(placement.side, "left");
    }

    // Center of placed entity must never land inside the subject's face bounding box
    const centerX = placement.x + placement.width * 0.5;
    const centerY = placement.y + placement.height * 0.5;
    const faceLeft = offsetFace.bounds.x * 1080;
    const faceRight = (offsetFace.bounds.x + offsetFace.bounds.width) * 1080;
    const faceTop = offsetFace.bounds.y * 1440;
    const faceBottom = (offsetFace.bounds.y + offsetFace.bounds.height) * 1440;
    const insideFace =
      centerX >= faceLeft &&
      centerX <= faceRight &&
      centerY >= faceTop &&
      centerY <= faceBottom;
    assert.equal(
      insideFace,
      false,
      `Entity ${placement.entityId} center overlapped face box`,
    );
  }

  assert.ok(
    seenEntities.size >= 4,
    `Expected varied entity pool, got only ${seenEntities.size}`,
  );
});

test("analyzeSceneLuminance identifies darker half of a scene accurately", () => {
  const surface = Skia.Surface.Make(240, 320);
  assert.ok(surface);
  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  try {
    // Dark left half, bright right half
    paint.setColor(Skia.Color("#101014"));
    canvas.drawRect(Skia.XYWHRect(0, 0, 120, 320), paint);
    paint.setColor(Skia.Color("#d8d8dc"));
    canvas.drawRect(Skia.XYWHRect(120, 0, 120, 320), paint);

    const img = surface.makeImageSnapshot();
    try {
      const normal = luminanceMod.analyzeSceneLuminance(img, false);
      assert.ok(normal.leftDarkness > normal.rightDarkness + 0.5);
      assert.ok(normal.darkestX < 0.5);

      const flipped = luminanceMod.analyzeSceneLuminance(img, true);
      assert.ok(flipped.rightDarkness > flipped.leftDarkness + 0.5);
      assert.ok(flipped.darkestX > 0.5);
    } finally {
      img.dispose();
    }
  } finally {
    paint.dispose();
    surface.dispose();
  }
});

test("drawParanormalEntity blends all 7 entity assets cleanly without rectangular seams", () => {
  const files: readonly { id: ParanormalEntityId; path: string }[] = [
    {
      id: "watcher_shoulder",
      path: "../assets/entities/entity-watcher-shoulder.png",
    },
    {
      id: "doorway_lurker",
      path: "../assets/entities/entity-doorway-lurker.png",
    },
    {
      id: "passing_wraith",
      path: "../assets/entities/entity-passing-wraith.png",
    },
    {
      id: "tall_shadow_man",
      path: "../assets/entities/entity-tall-shadow-man.png",
    },
    {
      id: "ceiling_crawler",
      path: "../assets/entities/entity-ceiling-crawler.png",
    },
    {
      id: "reaching_hands",
      path: "../assets/entities/entity-reaching-hands.png",
    },
    { id: "bloody_handprint", path: "../assets/horror-handprint.png" },
  ];

  files.forEach(({ id, path }) => {
    const entityImg = loadAssetSkImage(new URL(path, import.meta.url));
    const surface = Skia.Surface.Make(400, 500);
    assert.ok(surface);
    const canvas = surface.getCanvas();
    const bgPaint = Skia.Paint();
    try {
      bgPaint.setColor(Skia.Color("#d0c8be")); // warm neutral wall
      canvas.drawRect(Skia.XYWHRect(0, 0, 400, 500), bgPaint);

      entityDrawMod.drawParanormalEntity(canvas, entityImg, {
        entityId: id,
        shotFraming: "scene",
        side: "right",
        x: 110,
        y: 80,
        width: 220,
        height: 280,
        flipX: false,
        rotationDeg: 0,
        opacity: 0.65,
        blurSigma: 2.0,
      });

      const snap = surface.makeImageSnapshot();
      try {
        const pixels = snap.readPixels();
        assert.ok(pixels);
        // Bottom-left corner (far outside entity rect) must remain untouched wall color
        const blOff = (490 * 400 + 10) * 4;
        assert.equal(pixels[blOff], 0xd0);
        assert.equal(pixels[blOff + 1], 0xc8);
        assert.equal(pixels[blOff + 2], 0xbe);

        // Inside the placement box, dark silhouette pixels must visibly alter the wall
        let altered = 0;
        for (let y = 80; y < 360; y += 4) {
          for (let x = 110; x < 330; x += 4) {
            const off = (y * 400 + x) * 4;
            if (pixels[off] < 0xb8 || pixels[off + 1] < 0xb0) altered += 1;
          }
        }
        assert.ok(
          altered > 60,
          `Expected ${id} to darken scene pixels, got only ${altered}`,
        );
      } finally {
        snap.dispose();
      }
    } finally {
      bgPaint.dispose();
      surface.dispose();
      entityImg.dispose();
    }
  });
});

test("on-device analyzer gives backend-style Spanish reports with no server", () => {
  const now = new Date("2026-10-31T14:00:00");
  const synced = analyzeCaptureLocally(
    {
      filterId: "original",
      byteSignature: "abcdef0123",
      fileSize: 120_000,
      entityId: "watcher_shoulder",
      entitySide: "left",
      faceEffect: "off",
    },
    now,
  );
  assert.ok(synced.verdict.startsWith("A lente limpio y sin alteraciones"));
  assert.ok(synced.whisper?.startsWith("«"));
  assert.match(synced.caseId, /^EXP-[0-9A-F]{4}-[0-9A-F]{4}$/);
  assert.equal(synced.checksum.length, 12);
  assert.equal(synced.phaseLabel, "SOMBRA A PLENA LUZ · ECO OCULTO");
  assert.equal(synced.source, "LOCAL_SPECTRAL_CORE");
  assert.ok(!/\{side\}|\{shoulder\}/.test(synced.anomalyType + synced.verdict));
  // Same photo and settings -> same report.
  assert.deepEqual(
    analyzeCaptureLocally(
      {
        filterId: "original",
        byteSignature: "abcdef0123",
        fileSize: 120_000,
        entityId: "watcher_shoulder",
        entitySide: "left",
        faceEffect: "off",
      },
      now,
    ),
    synced,
  );

  for (const faceEffect of ["smile", "demon", "skull", "faceless"]) {
    const cursed = analyzeCaptureLocally({ filterId: "abismo", faceEffect }, now);
    assert.ok(cursed.whisper?.startsWith("«"), faceEffect);
  }

  // Prototype-pollution safety
  const safe = analyzeCaptureLocally({
    filterId: "__proto__",
    entityId: "constructor",
    faceEffect: "toString",
  });
  assert.ok(safe.anomalyType.length > 5);
  assert.ok(safe.whisper?.startsWith("«"));

  assert.equal(
    resolveParanormalPhase(new Date("2026-10-31T03:00:00")).label,
    "03:00 · HORA MALDITA",
  );
  assert.equal(resolveThreatLevel(2), "LATENTE");
  assert.equal(resolveThreatLevel(9), "CRÍTICO");
  const calibrated = calibratePresetForPhase(
    { grainOpacity: 0.34, chromaticShift: 10 } as never,
    resolveParanormalPhase(new Date("2026-10-31T03:00:00")),
  );
  assert.equal(calibrated.grainOpacity, 0.35);
  assert.equal(calibrated.chromaticShift, 12);
});

test("worst-case matrix: 1,440 combinations stay 100% inside photo bounds and avoid top-hair collisions", () => {
  const dimensions: readonly [number, number][] = [
    [1080, 1920], // 9:16 tall portrait
    [1536, 2048], // 3:4 standard portrait
    [1080, 1080], // 1:1 square
    [2048, 1536], // 4:3 landscape
    [1920, 1080], // 16:9 widescreen
    [2520, 1080], // 21:9 ultra-panoramic
  ];
  const faces: readonly (DetectedFaceLandmarks | null)[] = [
    null,
    makeFace(0.32, 0.28, 0.36, 0.34), // balanced selfie
    makeFace(0.28, 0.14, 0.42, 0.52), // tight top-hair close-up selfie (no ceiling clearance)
    makeFace(0.11, 0.12, 0.78, 0.68), // macro face filling nearly entire width
    makeFace(0.02, 0.22, 0.34, 0.34), // flush-left selfie
    makeFace(0.64, 0.22, 0.34, 0.34), // flush-right selfie
    makeFace(0.42, 0.2, 0.14, 0.16), // full-body portrait
    makeFace(0.35, 0.66, 0.3, 0.28), // low-frame selfie with large ceiling space
  ];
  const luminances: readonly SceneLuminanceMap[] = [
    {
      ...NEUTRAL_LUM,
      overallBrightness: 0.04,
      leftDarkness: 0.96,
      rightDarkness: 0.94,
    },
    NEUTRAL_LUM,
    {
      ...NEUTRAL_LUM,
      overallBrightness: 0.94,
      leftDarkness: 0.06,
      rightDarkness: 0.08,
    },
  ];

  dimensions.forEach(([w, h]) => {
    faces.forEach((face, faceIdx) => {
      luminances.forEach((lum) => {
        for (let seed = 0; seed < 10; seed += 1) {
          const p = pickParanormalEntityPlacement({
            width: w,
            height: h,
            face,
            luminance: lum,
            seed,
            filterId: seed % 2 === 0 ? "noir" : "original",
          });

          assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
          assert.ok(p.width > 0 && p.height > 0);
          assert.ok(
            p.x >= 0 && p.y >= 0 && p.x + p.width <= w && p.y + p.height <= h,
            `Out-of-bounds ${p.entityId} (${p.x},${p.y},${p.width}x${p.height}) in ${w}x${h}`,
          );
          assert.ok(p.opacity >= 0.56 && p.opacity <= 0.84);

          // Tight top-hair selfie (faceIdx === 2 or 3) must remap away from ceiling_crawler
          if (faceIdx === 2 || faceIdx === 3) {
            assert.notEqual(
              p.entityId,
              "ceiling_crawler",
              "Close-up top-hair selfie must not bury ceiling_crawler in hair",
            );
          }

          // Pitch-black room must enable ambient mist separation for dark silhouettes
          if (
            lum.overallBrightness < 0.1 &&
            p.entityId !== "bloody_handprint"
          ) {
            assert.ok((p.ambientMistOpacity ?? 0) >= 0.05);
          }
        }
      });
    });
  });
});

test("pitch-black room ambient mist keeps dark silhouettes visible against near-black walls", () => {
  const watcherImg = loadAssetSkImage(
    new URL("../assets/entities/entity-watcher-shoulder.png", import.meta.url),
  );
  const surface = Skia.Surface.Make(320, 400);
  assert.ok(surface);
  const canvas = surface.getCanvas();
  const bg = Skia.Paint();
  try {
    bg.setColor(Skia.Color("#08080c"));
    canvas.drawRect(Skia.XYWHRect(0, 0, 320, 400), bg);

    entityDrawMod.drawParanormalEntity(canvas, watcherImg, {
      entityId: "watcher_shoulder",
      shotFraming: "scene",
      side: "left",
      x: 40,
      y: 60,
      width: 200,
      height: 266,
      flipX: false,
      rotationDeg: 0,
      opacity: 0.78,
      blurSigma: 2.0,
      ambientMistOpacity: 0.2,
    });

    const snap = surface.makeImageSnapshot();
    try {
      const pixels = snap.readPixels();
      assert.ok(pixels);
      let mistLitPixels = 0;
      for (let y = 60; y < 326; y += 4) {
        for (let x = 40; x < 240; x += 4) {
          const off = (y * 320 + x) * 4;
          if (pixels[off] > 18 || pixels[off + 2] > 22) mistLitPixels += 1;
        }
      }
      assert.ok(
        mistLitPixels > 80,
        `Expected ghostly mist contrast in pitch-black room, got ${mistLitPixels}`,
      );
    } finally {
      snap.dispose();
    }
  } finally {
    bg.dispose();
    surface.dispose();
    watcherImg.dispose();
  }
});
