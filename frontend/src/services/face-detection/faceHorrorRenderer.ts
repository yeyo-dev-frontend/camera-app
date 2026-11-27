import {
  BlendMode,
  BlurStyle,
  FilterMode,
  MipmapMode,
  Skia,
  TileMode,
  type SkCanvas,
  type SkHostRect,
  type SkImage,
  type SkPaint,
} from "@shopify/react-native-skia";

import type {
  DetectedFaceLandmarks,
  FaceEffectMode,
  NormalizedPoint,
} from "./faceDetectorWorklet";

export interface FaceHorrorTextures {
  readonly possessed?: SkImage | null;
  readonly smile?: SkImage | null;
  readonly wraith?: SkImage | null;
}

export interface FaceEffectRenderOptions {
  readonly phase?: number;
  readonly textures?: FaceHorrorTextures | null;
}

interface TextureAnchorConfig {
  readonly eyeMidX: number;
  readonly eyeY: number;
  readonly eyeSpan: number;
  readonly eyeToMouth: number;
  readonly opacity: number;
}

// Measured exact UV anchors on the 512x512 Multiply SFX textures
const TEXTURE_ANCHORS: Record<
  Exclude<FaceEffectMode, "off">,
  TextureAnchorConfig
> = {
  possessed: {
    eyeMidX: 0.499,
    eyeY: 0.301,
    eyeSpan: 0.426,
    eyeToMouth: 0.455,
    opacity: 0.94,
  },
  smile: {
    eyeMidX: 0.499,
    eyeY: 0.325,
    eyeSpan: 0.431,
    eyeToMouth: 0.427,
    opacity: 0.92,
  },
  wraith: {
    eyeMidX: 0.499,
    eyeY: 0.369,
    eyeSpan: 0.371,
    eyeToMouth: 0.39,
    opacity: 0.95,
  },
};

function drawFeatheredPolygon(
  canvas: SkCanvas,
  paint: SkPaint,
  points: readonly NormalizedPoint[],
  outW: number,
  outH: number,
  color: string,
  blurSigma: number,
  blendMode: BlendMode = BlendMode.SrcOver,
): void {
  "worklet";
  if (points.length < 3) return;
  const builder = Skia.PathBuilder.Make();
  builder.moveTo(points[0].x * outW, points[0].y * outH);
  for (let i = 1; i < points.length; i++) {
    builder.lineTo(points[i].x * outW, points[i].y * outH);
  }
  builder.close();
  const path = builder.detach();
  const blur =
    blurSigma > 0.5
      ? Skia.MaskFilter.MakeBlur(BlurStyle.Normal, blurSigma, true)
      : null;
  try {
    paint.reset();
    paint.setAntiAlias(true);
    paint.setBlendMode(blendMode);
    paint.setColor(Skia.Color(color));
    if (blur) paint.setMaskFilter(blur);
    canvas.drawPath(path, paint);
  } finally {
    blur?.dispose();
    path.dispose();
    builder.dispose();
  }
}

function drawAlmondEyeFill(
  canvas: SkCanvas,
  paint: SkPaint,
  rect: SkHostRect,
  ex: number,
  ey: number,
  rx: number,
  ry: number,
  angleDeg: number,
  color: string,
  blurSigma: number,
  blendMode: BlendMode = BlendMode.SrcOver,
): void {
  "worklet";
  const blur =
    blurSigma > 0.5
      ? Skia.MaskFilter.MakeBlur(BlurStyle.Normal, blurSigma, true)
      : null;
  try {
    canvas.save();
    canvas.translate(ex, ey);
    canvas.rotate(angleDeg, 0, 0);
    paint.reset();
    paint.setAntiAlias(true);
    paint.setBlendMode(blendMode);
    paint.setColor(Skia.Color(color));
    if (blur) paint.setMaskFilter(blur);
    rect.setXYWH(-rx, -ry, rx * 2, ry * 2);
    canvas.drawOval(rect, paint);
    canvas.restore();
  } finally {
    blur?.dispose();
  }
}

function drawAlignedMultiplyTexture(
  canvas: SkCanvas,
  paint: SkPaint,
  texture: SkImage,
  anchor: TextureAnchorConfig,
  lx: number,
  ly: number,
  rx: number,
  ry: number,
  mx: number,
  my: number,
): void {
  "worklet";
  const texW = texture.width();
  const texH = texture.height();
  if (texW <= 0 || texH <= 0) return;

  const eyeMidX = (lx + rx) * 0.5;
  const eyeMidY = (ly + ry) * 0.5;
  const eyeDist = Math.max(12, Math.hypot(rx - lx, ry - ly));
  const angleDeg = (Math.atan2(ry - ly, Math.max(1, rx - lx)) * 180) / Math.PI;
  const eyeToMouth = Math.max(
    eyeDist * 0.65,
    Math.hypot(mx - eyeMidX, my - eyeMidY),
  );

  const scaleX = eyeDist / (anchor.eyeSpan * texW);
  const rawScaleY = eyeToMouth / (anchor.eyeToMouth * texH);
  const scaleY = Math.min(scaleX * 1.28, Math.max(scaleX * 0.78, rawScaleY));

  const src = Skia.XYWHRect(0, 0, texW, texH);
  const dst = Skia.XYWHRect(
    -anchor.eyeMidX * texW,
    -anchor.eyeY * texH,
    texW,
    texH,
  );

  try {
    canvas.save();
    canvas.translate(eyeMidX, eyeMidY);
    canvas.rotate(angleDeg, 0, 0);
    canvas.scale(scaleX, scaleY);
    paint.reset();
    paint.setAntiAlias(true);
    paint.setBlendMode(BlendMode.Multiply);
    paint.setAlphaf(anchor.opacity);
    canvas.drawImageRectOptions(
      texture,
      src,
      dst,
      FilterMode.Linear,
      MipmapMode.None,
      paint,
    );
    canvas.restore();
  } finally {
    src.dispose();
    dst.dispose();
  }
}

function drawEyeDarkeningAndGlint(
  canvas: SkCanvas,
  paint: SkPaint,
  rect: SkHostRect,
  face: DetectedFaceLandmarks,
  mode: Exclude<FaceEffectMode, "off">,
  outW: number,
  outH: number,
  phase: number,
): void {
  "worklet";
  const lx = face.leftEye.x * outW;
  const ly = face.leftEye.y * outH;
  const rx = face.rightEye.x * outW;
  const ry = face.rightEye.y * outH;
  const eyeDist = Math.max(16, Math.hypot(rx - lx, ry - ly));
  const angleDeg = (Math.atan2(ry - ly, Math.max(1, rx - lx)) * 180) / Math.PI;
  const eyeHalfW = eyeDist * 0.24;
  const eyeHalfH = eyeHalfW * (face.eyesClosed ? 0.3 : 0.46);
  const feather = Math.max(2.5, eyeHalfW * 0.28);

  const eyePairs: readonly [
    number,
    number,
    readonly NormalizedPoint[] | undefined,
  ][] = [
    [lx, ly, face.leftEyeContour],
    [rx, ry, face.rightEyeContour],
  ];

  for (let i = 0; i < eyePairs.length; i++) {
    const [ex, ey, contour] = eyePairs[i];

    if (mode === "possessed") {
      // Exact pitch-black demonic sclera inside the real eyelid polygon
      if (contour && contour.length >= 4) {
        drawFeatheredPolygon(
          canvas,
          paint,
          contour,
          outW,
          outH,
          "rgba(4, 0, 5, 0.94)",
          feather,
          BlendMode.SrcOver,
        );
      } else {
        drawAlmondEyeFill(
          canvas,
          paint,
          rect,
          ex,
          ey,
          eyeHalfW,
          eyeHalfH,
          angleDeg,
          "rgba(4, 0, 5, 0.92)",
          feather,
        );
      }

      // Subtle haunting crimson-amber pinpoint reflection deep inside the black eye
      if (!face.eyesClosed) {
        const pulse = 0.72 + 0.28 * Math.sin(phase * Math.PI * 2);
        const glintR = Math.max(2.2, eyeHalfW * 0.28);
        const glintShader = Skia.Shader.MakeRadialGradient(
          Skia.Point(ex, ey),
          glintR,
          [
            Skia.Color(`rgba(255, 210, 180, ${(0.75 * pulse).toFixed(2)})`),
            Skia.Color(`rgba(190, 14, 24, ${(0.65 * pulse).toFixed(2)})`),
            Skia.Color("transparent"),
          ],
          [0, 0.45, 1],
          TileMode.Clamp,
        );
        if (glintShader) {
          paint.reset();
          paint.setAntiAlias(true);
          paint.setBlendMode(BlendMode.Screen);
          paint.setShader(glintShader);
          rect.setXYWH(ex - glintR, ey - glintR, glintR * 2, glintR * 2);
          canvas.drawRect(rect, paint);
          glintShader.dispose();
        }
      }
    } else if (mode === "smile") {
      // Uncanny shadowy eye-rim & dilated dark pupil (preserves staring real eye)
      const rimR = eyeHalfW * 1.15;
      const rimShader = Skia.Shader.MakeRadialGradient(
        Skia.Point(ex, ey),
        rimR,
        [
          Skia.Color("rgba(8, 2, 10, 0.28)"),
          Skia.Color("rgba(22, 6, 12, 0.45)"),
          Skia.Color("transparent"),
        ],
        [0, 0.55, 1],
        TileMode.Clamp,
      );
      if (rimShader) {
        paint.reset();
        paint.setAntiAlias(true);
        paint.setBlendMode(BlendMode.Multiply);
        paint.setShader(rimShader);
        rect.setXYWH(ex - rimR, ey - rimR, rimR * 2, rimR * 2);
        canvas.drawRect(rect, paint);
        rimShader.dispose();
      }
    } else if (mode === "wraith") {
      // Completely hollowed pitch-black ghostly sockets (The Grudge / Insidious)
      if (contour && contour.length >= 4) {
        drawFeatheredPolygon(
          canvas,
          paint,
          contour,
          outW,
          outH,
          "rgba(0, 1, 4, 0.96)",
          feather * 1.4,
          BlendMode.SrcOver,
        );
      } else {
        drawAlmondEyeFill(
          canvas,
          paint,
          rect,
          ex,
          ey,
          eyeHalfW * 1.12,
          eyeHalfH * 1.25,
          angleDeg,
          "rgba(0, 1, 4, 0.96)",
          feather * 1.35,
        );
      }
    }
  }
}

function drawMouthAbyss(
  canvas: SkCanvas,
  paint: SkPaint,
  rect: SkHostRect,
  face: DetectedFaceLandmarks,
  outW: number,
  outH: number,
): void {
  "worklet";
  if (face.mouth.openness <= 0.16) return;
  const openT = Math.min(1, (face.mouth.openness - 0.16) / 0.84);
  const mx = face.mouth.x * outW;
  const my = face.mouth.y * outH;
  const fw = face.bounds.width * outW;
  const feather = Math.max(3, fw * 0.025);

  if (face.mouthInnerContour && face.mouthInnerContour.length >= 6) {
    drawFeatheredPolygon(
      canvas,
      paint,
      face.mouthInnerContour,
      outW,
      outH,
      `rgba(2, 0, 3, ${(0.55 + openT * 0.42).toFixed(2)})`,
      feather,
      BlendMode.SrcOver,
    );
    return;
  }

  const rx = Math.max(10, face.mouth.width * outW * 0.48);
  const ry = Math.max(6, rx * (0.28 + openT * 0.55));
  const angleDeg =
    (Math.atan2(
      (face.rightEye.y - face.leftEye.y) * outH,
      Math.max(1, (face.rightEye.x - face.leftEye.x) * outW),
    ) *
      180) /
    Math.PI;
  drawAlmondEyeFill(
    canvas,
    paint,
    rect,
    mx,
    my,
    rx,
    ry,
    angleDeg,
    `rgba(3, 0, 4, ${(0.52 + openT * 0.44).toFixed(2)})`,
    feather * 1.3,
  );
}

export function drawFaceHorrorEffect(
  canvas: SkCanvas,
  face: DetectedFaceLandmarks | null | undefined,
  mode: FaceEffectMode,
  outW: number,
  outH: number,
  options: FaceEffectRenderOptions = {},
): void {
  "worklet";
  if (!face || mode === "off" || outW <= 0 || outH <= 0) return;

  const phase = options.phase ?? 0.35;
  const textures = options.textures;
  const paint = Skia.Paint();
  const rect = Skia.XYWHRect(0, 0, 1, 1);

  try {
    const lx = face.leftEye.x * outW;
    const ly = face.leftEye.y * outH;
    const rx = face.rightEye.x * outW;
    const ry = face.rightEye.y * outH;
    const mx = face.mouth.x * outW;
    const my = face.mouth.y * outH;

    // 1) Photorealistic painted horror SFX makeup texture (BlendMode.Multiply)
    const activeTexture =
      mode === "possessed"
        ? textures?.possessed
        : mode === "smile"
          ? textures?.smile
          : textures?.wraith;

    if (activeTexture) {
      drawAlignedMultiplyTexture(
        canvas,
        paint,
        activeTexture,
        TEXTURE_ANCHORS[mode],
        lx,
        ly,
        rx,
        ry,
        mx,
        my,
      );
    }

    // 2) Exact ML Kit eye polygon darkening & subtle demonic glint
    drawEyeDarkeningAndGlint(
      canvas,
      paint,
      rect,
      face,
      mode,
      outW,
      outH,
      phase,
    );

    // 3) Pitch-black abyssal mouth shadow when opening the mouth
    drawMouthAbyss(canvas, paint, rect, face, outW, outH);

    // 4) Faint cold spectral aura around the head contour in Wraith mode
    if (mode === "wraith") {
      const fx = face.bounds.x * outW;
      const fy = face.bounds.y * outH;
      const fw = face.bounds.width * outW;
      const fh = face.bounds.height * outH;
      const auraR = Math.max(fw, fh) * 0.62;
      const auraShader = Skia.Shader.MakeRadialGradient(
        Skia.Point(fx + fw * 0.5, fy + fh * 0.48),
        auraR,
        [
          Skia.Color("rgba(185, 224, 238, 0.10)"),
          Skia.Color("rgba(55, 92, 114, 0.08)"),
          Skia.Color("transparent"),
        ],
        [0, 0.65, 1],
        TileMode.Clamp,
      );
      if (auraShader) {
        paint.reset();
        paint.setBlendMode(BlendMode.Screen);
        paint.setShader(auraShader);
        rect.setXYWH(
          fx + fw * 0.5 - auraR,
          fy + fh * 0.48 - auraR,
          auraR * 2,
          auraR * 2,
        );
        canvas.drawRect(rect, paint);
        auraShader.dispose();
      }
    }
  } finally {
    rect.dispose();
    paint.dispose();
  }
}
