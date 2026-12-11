export const HORROR_FACE_WARP_SKSL = `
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
    float2 pinchLocal = float2((cheekL - cheekR) * safeRadii.x * -0.13, 0.0);
    // Possessed twitch: a sharp sideways jerk for a few frames every cycle.
    float twitch = step(0.93, fract(phase * 3.0)) * sin(phase * 180.0);
    pinchLocal.x += twitch * faceMask * safeRadii.x * 0.035;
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
      p -= dL * bulge * 0.28;
    }
    float2 dR = xy - rightEye;
    float rR = length(dR) / eyeZone;
    if (rR < 1.0) {
      float bulge = (1.0 - rR * rR);
      p -= dR * bulge * 0.28;
    }

    // Pull mouth corners smoothly upward and outward into a haunting forced grin
    float2 mLocal = toLocal(xy, mouth) / safeRadii;
    float2 cornerL = mLocal - float2(-0.36, -0.02);
    float2 cornerR = mLocal - float2(0.36, -0.02);
    float wL = exp(-dot(cornerL, cornerL) * 8.2);
    float wR = exp(-dot(cornerR, cornerR) * 8.2);
    float2 grinLocal = float2(
      (wL - wR) * safeRadii.x * 0.095,
      (wL + wR) * safeRadii.y * 0.16
    );
    float2 jawScaled = mLocal * float2(1.65, 1.2);
    float jawPull = exp(-dot(jawScaled, jawScaled) * 5.8) * mouthOpen;
    grinLocal.y -= jawPull * safeRadii.y * 0.21;
    p += toWorld(grinLocal);
  } else if (mode >= 2.5 && mode < 3.5) {
    // ESPECTRO (The Grudge / Insidious): eerie downward spectral drag + skeletal cheeks
    float2 dL = toLocal(xy, leftEye) / safeRadii;
    float2 dR = toLocal(xy, rightEye) / safeRadii;
    float2 sL = (dL - float2(0.0, 0.18)) * float2(2.6, 1.35);
    float2 sR = (dR - float2(0.0, 0.18)) * float2(2.6, 1.35);
    float melt = exp(-dot(sL, sL) * 4.8) + exp(-dot(sR, sR) * 4.8);
    float wave = sin(fNorm.y * 11.0 + phase * 6.28318) * 0.011;
    float2 dragLocal = float2(
      wave * faceMask * safeRadii.x,
      -melt * safeRadii.y * 0.18
    );
    p += toWorld(dragLocal);
  } else if (mode >= 3.5 && mode < 4.5) {
    // DEMONIO: furious lowered brows + sharp sunken cheeks
    float2 bL = fNorm - float2(-0.34, -0.34);
    float2 bR = fNorm - float2(0.34, -0.34);
    float brow = exp(-dot(bL, bL) * 14.0) + exp(-dot(bR, bR) * 14.0);
    float inner = exp(-dot(fNorm - float2(0.0, -0.3), fNorm - float2(0.0, -0.3)) * 18.0);
    float2 cL = fNorm - float2(-0.58, 0.25);
    float2 cR = fNorm - float2(0.58, 0.25);
    float cheek = exp(-dot(cL, cL) * 9.0) - exp(-dot(cR, cR) * 9.0);
    float2 demonLocal = float2(
      cheek * safeRadii.x * -0.15,
      -(brow * 0.07 + inner * 0.1) * safeRadii.y
    );
    p += toWorld(demonLocal);
  } else if (mode >= 4.5 && mode < 5.5) {
    // CALAVERA: hollow cheeks and a narrow, bony jaw
    float2 cL = fNorm - float2(-0.55, 0.3);
    float2 cR = fNorm - float2(0.55, 0.3);
    float cheek = exp(-dot(cL, cL) * 8.0) - exp(-dot(cR, cR) * 8.0);
    float jaw = smoothstep(0.35, 0.95, fNorm.y) * faceMask;
    float2 skullLocal = float2(
      cheek * safeRadii.x * -0.17 + fLocal.x * jaw * 0.16,
      0.0
    );
    p += toWorld(skullLocal);
  } else if (mode >= 5.5) {
    // SIN ROSTRO: eyes and mouth are filled with the skin around them
    float eyeZone = max(eyeRadius * 2.3, 1.0);
    float2 lift = toWorld(float2(0.0, -eyeZone * 1.25));
    float wL = exp(-dot(xy - leftEye, xy - leftEye) / (eyeZone * eyeZone) * 2.2);
    float wR = exp(-dot(xy - rightEye, xy - rightEye) / (eyeZone * eyeZone) * 2.2);
    float2 mLocal = toLocal(xy, mouth) / safeRadii;
    float2 mScaled = mLocal * float2(1.7, 3.2);
    float wM = exp(-dot(mScaled, mScaled) * 3.0);
    float side = clamp(mLocal.x * 5.0, -1.0, 1.0);
    float2 cheekShift = toWorld(float2(side * safeRadii.x * 0.42, -safeRadii.y * 0.05));
    p += lift * min(1.0, wL + wR) + cheekShift * wM;
  }

  p = clamp(p, float2(0.5), resolution - float2(0.5));
  half4 col = image.eval(p);
  if (mode >= 5.5) {
    // Soften the patched skin so no feature edges survive.
    float r = max(eyeRadius * 0.35, 1.0);
    half4 blur = col * half(0.36);
    blur += image.eval(clamp(p + float2(r, 0.0), float2(0.5), resolution - float2(0.5))) * half(0.16);
    blur += image.eval(clamp(p - float2(r, 0.0), float2(0.5), resolution - float2(0.5))) * half(0.16);
    blur += image.eval(clamp(p + float2(0.0, r), float2(0.5), resolution - float2(0.5))) * half(0.16);
    blur += image.eval(clamp(p - float2(0.0, r), float2(0.5), resolution - float2(0.5))) * half(0.16);
    col = mix(col, blur, half(faceMask));
  }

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
  } else if (mode >= 2.5 && mode < 3.5) {
    // Deathly pale moonlight ash tone + dark haunted surround
    half3 wraith = mix(col.rgb, half3(lum * 0.84, lum * 0.95, lum * 1.05), half(faceMask * 0.78));
    wraith = mix(wraith, wraith * wraith * half(1.42), half(faceMask * 0.34));
    col.rgb = clamp(wraith, half3(0.0), half3(1.0)) * half(mix(0.48, 1.0, smoothstep(1.95, 0.78, fDist)));
  } else if (mode >= 3.5 && mode < 4.5) {
    // Infernal red skin, crushed blacks, burning surround
    half3 demon = mix(col.rgb, half3(lum * 1.32, lum * 0.34, lum * 0.22), half(faceMask * 0.74));
    demon = (demon - half3(0.45)) * half(1.0 + faceMask * 0.35) + half3(0.45);
    half3 ember = half3(0.2, 0.02, 0.0) * half((1.0 - faceMask) * 0.35);
    col.rgb = clamp(demon * half(bgDarken * 0.9) + ember, half3(0.0), half3(1.0));
  } else if (mode >= 4.5 && mode < 5.5) {
    // Bleached bone with deep shadows
    half3 bone = mix(col.rgb, half3(lum * 1.08, lum * 1.03, lum * 0.9), half(faceMask * 0.88));
    bone = pow(max(bone, half3(0.001)), half3(1.0 + faceMask * 0.55));
    bone = (bone - half3(0.5)) * half(1.0 + faceMask * 0.45) + half3(0.5);
    col.rgb = clamp(bone, half3(0.0), half3(1.0)) * half(mix(0.4, 1.0, smoothstep(1.9, 0.8, fDist)));
  } else if (mode >= 5.5) {
    // Waxy, bloodless skin in a dim room
    half3 wax = mix(col.rgb, half3(lum * 1.02, lum * 0.97, lum * 0.93), half(faceMask * 0.6));
    col.rgb = clamp(wax, half3(0.0), half3(1.0)) * half(bgDarken * 0.92);
  }

  return col;
}
`;
