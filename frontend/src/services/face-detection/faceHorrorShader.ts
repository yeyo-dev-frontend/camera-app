import {
  FilterMode,
  MipmapMode,
  Skia,
  TileMode,
  type SkImage,
  type SkMatrix,
  type SkRuntimeEffect,
  type SkShader,
} from "@shopify/react-native-skia";

import type { FrameGeometry } from "../../types/filters";
import type {
  DetectedFaceLandmarks,
  FaceEffectMode,
} from "./faceDetectorWorklet";

declare global {
  var __horrorFaceWarpEffect: SkRuntimeEffect | null | undefined;
}

const HORROR_FACE_WARP_SKSL = `
uniform shader image;
uniform float2 resolution;
uniform float mode;
uniform float phase;
uniform float2 faceCenter;
uniform float2 faceRadii;
uniform float headCos;
uniform float headSin;
uniform float2 leftEye;
uniform float2 rightEye;
uniform float2 mouth;
uniform float eyeRadius;
uniform float mouthOpen;

float2 toLocal(float2 p, float2 origin) {
  float2 d = p - origin;
  return float2(d.x * headCos + d.y * headSin, -d.x * headSin + d.y * headCos);
}

float2 toWorld(float2 d) {
  return float2(d.x * headCos - d.y * headSin, d.x * headSin + d.y * headCos);
}

half4 main(float2 xy) {
  float2 p = xy;
  float2 safeRadii = max(faceRadii, float2(1.0));
  float2 fLocal = toLocal(xy, faceCenter);
  float2 fNorm = fLocal / safeRadii;
  float fDist = length(fNorm);
  float faceMask = smoothstep(1.22, 0.36, fDist);

  if (mode > 0.5 && mode < 1.5) {
    // POSEIDO: skeletal gaunt cheek hollows + demonic jaw drop on mouth open
    float2 cL = fNorm - float2(-0.56, 0.22);
    float2 cR = fNorm - float2(0.56, 0.22);
    float cheekL = exp(-dot(cL, cL) * 9.0);
    float cheekR = exp(-dot(cR, cR) * 9.0);
    float2 pinchLocal = float2((cheekL - cheekR) * safeRadii.x * -0.095, 0.0);
    p += toWorld(pinchLocal);

    if (mouthOpen > 0.08) {
      float2 mLocal = toLocal(xy, mouth) / safeRadii;
      float2 mScaled = mLocal * float2(1.55, 1.25);
      float mInf = exp(-dot(mScaled, mScaled) * 5.2);
      float2 stretchLocal = float2(
        -mLocal.x * mInf * mouthOpen * safeRadii.x * 0.14,
        -mInf * mouthOpen * safeRadii.y * 0.25
      );
      p += toWorld(stretchLocal);
    }
  } else if (mode >= 1.5 && mode < 2.5) {
    // SONRISA ("Smile" / Uncanny Valley): enlarged staring eyes + sinister upturned grin
    float eyeZone = max(eyeRadius * 2.05, 1.0);
    float2 dL = xy - leftEye;
    float rL = length(dL) / eyeZone;
    if (rL < 1.0) {
      float bulge = (1.0 - rL * rL);
      p -= dL * bulge * 0.21;
    }
    float2 dR = xy - rightEye;
    float rR = length(dR) / eyeZone;
    if (rR < 1.0) {
      float bulge = (1.0 - rR * rR);
      p -= dR * bulge * 0.21;
    }

    // Pull mouth corners smoothly upward and outward into a haunting forced grin
    float2 mLocal = toLocal(xy, mouth) / safeRadii;
    float2 cornerL = mLocal - float2(-0.36, -0.02);
    float2 cornerR = mLocal - float2(0.36, -0.02);
    float wL = exp(-dot(cornerL, cornerL) * 8.2);
    float wR = exp(-dot(cornerR, cornerR) * 8.2);
    float2 grinLocal = float2(
      (wL - wR) * safeRadii.x * 0.095,
      (wL + wR) * safeRadii.y * 0.115
    );
    float2 jawScaled = mLocal * float2(1.65, 1.2);
    float jawPull = exp(-dot(jawScaled, jawScaled) * 5.8) * mouthOpen;
    grinLocal.y -= jawPull * safeRadii.y * 0.21;
    p += toWorld(grinLocal);
  } else if (mode >= 2.5) {
    // ESPECTRO (The Grudge / Insidious): eerie downward spectral drag + skeletal cheeks
    float2 dL = toLocal(xy, leftEye) / safeRadii;
    float2 dR = toLocal(xy, rightEye) / safeRadii;
    float2 sL = (dL - float2(0.0, 0.18)) * float2(2.6, 1.35);
    float2 sR = (dR - float2(0.0, 0.18)) * float2(2.6, 1.35);
    float melt = exp(-dot(sL, sL) * 4.8) + exp(-dot(sR, sR) * 4.8);
    float wave = sin(fNorm.y * 11.0 + phase * 6.28318) * 0.011;
    float2 dragLocal = float2(
      wave * faceMask * safeRadii.x,
      -melt * safeRadii.y * 0.13
    );
    p += toWorld(dragLocal);
  }

  p = clamp(p, float2(0.5), resolution - float2(0.5));
  half4 col = image.eval(p);

  half lum = dot(col.rgb, half3(0.299, 0.587, 0.114));
  float bgDarken = mix(0.62, 1.0, smoothstep(2.15, 0.85, fDist));

  if (mode > 0.5 && mode < 1.5) {
    // Pale corpse desaturation + crushed ominous shadows
    half3 pale = mix(col.rgb, half3(lum * 0.94, lum * 0.93, lum * 0.90), half(faceMask * 0.56));
    pale = pow(max(pale, half3(0.001)), half3(1.0 + faceMask * 0.15));
    col.rgb = pale * half(bgDarken);
  } else if (mode >= 1.5 && mode < 2.5) {
    // Cold sickly high-contrast psychological horror tint
    half3 cold = mix(col.rgb, half3(lum * 0.86, lum * 0.94, lum * 0.98), half(faceMask * 0.52));
    cold = (cold - half3(0.5)) * half(1.0 + faceMask * 0.24) + half3(0.5);
    col.rgb = clamp(cold, half3(0.0), half3(1.0)) * half(bgDarken * 0.94);
  } else if (mode >= 2.5) {
    // Deathly pale moonlight ash tone + dark haunted surround
    half3 wraith = mix(col.rgb, half3(lum * 0.84, lum * 0.95, lum * 1.05), half(faceMask * 0.78));
    wraith = mix(wraith, wraith * wraith * half(1.42), half(faceMask * 0.34));
    col.rgb = clamp(wraith, half3(0.0), half3(1.0)) * half(mix(0.48, 1.0, smoothstep(1.95, 0.78, fDist)));
  }

  return col;
}
`;

export function getHorrorFaceWarpEffect(): SkRuntimeEffect | null {
  "worklet";
  if (globalThis.__horrorFaceWarpEffect !== undefined) {
    return globalThis.__horrorFaceWarpEffect;
  }
  try {
    globalThis.__horrorFaceWarpEffect =
      Skia.RuntimeEffect.Make(HORROR_FACE_WARP_SKSL) ?? null;
  } catch {
    globalThis.__horrorFaceWarpEffect = null;
  }
  return globalThis.__horrorFaceWarpEffect;
}

export function buildUprightImageMatrix(
  srcW: number,
  srcH: number,
  outW: number,
  outH: number,
  source: FrameGeometry | null,
): SkMatrix {
  "worklet";
  const m = Skia.Matrix();
  if (!source) {
    m.scale(outW / Math.max(1, srcW), outH / Math.max(1, srcH));
    return m;
  }
  m.translate(outW * 0.5, outH * 0.5);
  m.scale(
    (outW / Math.max(1, source.width)) * (source.mirrored ? -1 : 1),
    outH / Math.max(1, source.height),
  );
  if (source.rotation !== 0) {
    m.rotate((source.rotation * Math.PI) / 180);
  }
  m.translate(-srcW * 0.5, -srcH * 0.5);
  return m;
}

export function createHorrorWarpShader(
  skImage: SkImage,
  srcW: number,
  srcH: number,
  outW: number,
  outH: number,
  source: FrameGeometry | null,
  face: DetectedFaceLandmarks,
  mode: FaceEffectMode,
  phase: number,
): SkShader | null {
  "worklet";
  const modeCode =
    mode === "possessed" ? 1 : mode === "smile" ? 2 : mode === "wraith" ? 3 : 0;
  if (modeCode === 0) return null;

  const effect = getHorrorFaceWarpEffect();
  if (!effect) return null;

  const matrix = buildUprightImageMatrix(srcW, srcH, outW, outH, source);
  let imageShader: SkShader | null = null;
  try {
    imageShader = skImage.makeShaderOptions(
      TileMode.Clamp,
      TileMode.Clamp,
      FilterMode.Linear,
      MipmapMode.None,
      matrix,
    );
    if (!imageShader) return null;

    const fw = face.bounds.width * outW;
    const fh = face.bounds.height * outH;
    const fx = face.bounds.x * outW;
    const fy = face.bounds.y * outH;
    const lx = face.leftEye.x * outW;
    const ly = face.leftEye.y * outH;
    const rx = face.rightEye.x * outW;
    const ry = face.rightEye.y * outH;
    const mx = face.mouth.x * outW;
    const my = face.mouth.y * outH;
    const angleRad = Math.atan2(ry - ly, Math.max(1, rx - lx));
    const eyeRadius = Math.max(8, Math.hypot(rx - lx, ry - ly) * 0.25);

    const uniforms = [
      outW,
      outH,
      modeCode,
      phase,
      fx + fw * 0.5,
      fy + fh * 0.5,
      fw * 0.5,
      fh * 0.5,
      Math.cos(angleRad),
      Math.sin(angleRad),
      lx,
      ly,
      rx,
      ry,
      mx,
      my,
      eyeRadius,
      face.mouth.openness,
    ];

    return effect.makeShaderWithChildren(uniforms, [imageShader]);
  } catch {
    return null;
  } finally {
    imageShader?.dispose();
    matrix.dispose();
  }
}
