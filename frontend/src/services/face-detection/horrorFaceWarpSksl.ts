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
uniform float hasOutline;
uniform float2 outlineCenter;
uniform float outlineR[24];

// Distance from the outline centre to the real face edge in the direction
// of d, interpolated between the 24 radial samples (ML Kit FACE contour).
float outlineRadius(float2 d) {
  float pos = (atan(d.y, d.x) + 3.14159265) / 6.2831853 * 24.0 - 0.5;
  float i0 = floor(pos);
  float f = pos - i0;
  float a = mod(i0, 24.0);
  float b = mod(i0 + 1.0, 24.0);
  float ra = 0.0;
  float rb = 0.0;
  for (int k = 0; k < 24; k++) {
    float fk = float(k);
    if (abs(fk - a) < 0.5) ra = outlineR[k];
    if (abs(fk - b) < 0.5) rb = outlineR[k];
  }
  return mix(ra, rb, f);
}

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
  // Colour coverage: the whole head, forehead to chin and ear to ear, at full
  // strength with only a short feather, so no bare skin shows at the edges.
  float skinMask;
  float skinDist;
  if (hasOutline > 0.5) {
    // Mould from the detected face outline: covers exactly the face, with
    // a thin feather, so nothing spills onto the background as a halo.
    float2 od = xy - outlineCenter;
    float edge = max(outlineRadius(od), 1.0);
    // Lift the top edge a little so the upper forehead is covered too.
    float up = smoothstep(0.0, -1.0, od.y / edge);
    edge *= 1.0 + 0.1 * up;
    skinDist = length(od) / edge;
    skinMask = smoothstep(1.04, 0.9, skinDist);
  } else {
    float2 skinNorm = (fLocal - float2(0.0, -0.1 * safeRadii.y)) / (safeRadii * float2(0.98, 1.12));
    skinDist = length(skinNorm);
    skinMask = smoothstep(1.0, 0.84, skinDist);
  }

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
  }

  p = clamp(p, float2(0.5), resolution - float2(0.5));
  half4 col = image.eval(p);
  if (mode >= 5.5) {
    // SIN ROSTRO: the eyes, nose and mouth are replaced by smooth blank skin
    // synthesised from the cheeks and forehead, like a mannequin.
    float2 eyeMid = (leftEye + rightEye) * 0.5;
    float2 featCenter = mix(eyeMid, mouth, 0.45);
    float eyeSpan = max(length(rightEye - leftEye), 4.0);
    float featH = max(length(mouth - eyeMid), 4.0);
    // q: 1.0 reaches just past the outer eye corners / below the mouth.
    float2 q = toLocal(xy, featCenter) / float2(eyeSpan * 0.95, featH * 1.05);
    float featDist = length(q);
    float blank = smoothstep(1.05, 0.7, featDist);
    if (blank > 0.001) {
      float r = max(eyeRadius * 0.9, 2.0);
      float2 cheekL = featCenter + toWorld(float2(-eyeSpan * 0.72, featH * 0.35));
      float2 cheekR = featCenter + toWorld(float2(eyeSpan * 0.72, featH * 0.35));
      float2 brow = eyeMid + toWorld(float2(0.0, -featH * 0.75));
      half3 cL = half3(0.0);
      half3 cR = half3(0.0);
      half3 cB = half3(0.0);
      for (int i = 0; i < 5; i++) {
        float a = float(i) * 1.5708;
        float2 o = float2(cos(a), sin(a)) * r * (i == 0 ? 0.0 : 1.0);
        cL += image.eval(clamp(cheekL + o, float2(0.5), resolution - float2(0.5))).rgb;
        cR += image.eval(clamp(cheekR + o, float2(0.5), resolution - float2(0.5))).rgb;
        cB += image.eval(clamp(brow + o, float2(0.5), resolution - float2(0.5))).rgb;
      }
      cL /= half(5.0);
      cR /= half(5.0);
      cB /= half(5.0);
      half3 skin = mix(cL, cR, half(smoothstep(-0.7, 0.7, q.x)));
      skin = mix(skin, cB, half(smoothstep(0.1, -0.7, q.y) * 0.6));
      // Soft rounded form: darker toward the edges, faint sockets where the
      // eyes used to be and a ghost of a nose ridge.
      float form = 1.0 - 0.16 * featDist * featDist;
      float2 sL = toLocal(xy, leftEye) / max(eyeRadius * 2.2, 1.0);
      float2 sR = toLocal(xy, rightEye) / max(eyeRadius * 2.2, 1.0);
      float socket = exp(-dot(sL, sL) * 1.6) + exp(-dot(sR, sR) * 1.6);
      float ridge = exp(-q.x * q.x * 160.0) * smoothstep(0.45, -0.05, q.y) * smoothstep(-0.55, -0.1, q.y);
      // Skin grown over the features: faint healed creases where the eyes
      // and mouth were, plus fine grain so it reads as skin, not blur.
      float2 mL = toLocal(xy, mouth);
      float mouthCrease = exp(-pow(mL.y / max(featH * 0.035, 1.0), 2.0)) *
        smoothstep(eyeSpan * 0.42, eyeSpan * 0.2, abs(mL.x));
      float2 eL = toLocal(xy, leftEye);
      float2 eR = toLocal(xy, rightEye);
      float eyeCrease =
        exp(-pow(eL.y / max(featH * 0.03, 1.0), 2.0)) * smoothstep(eyeRadius * 1.6, eyeRadius * 0.6, abs(eL.x)) +
        exp(-pow(eR.y / max(featH * 0.03, 1.0), 2.0)) * smoothstep(eyeRadius * 1.6, eyeRadius * 0.6, abs(eR.x));
      float grain = fract(sin(dot(floor(xy), float2(12.9898, 78.233))) * 43758.5453) - 0.5;
      half3 blankSkin = skin * half(form - socket * 0.1 + ridge * 0.06 - mouthCrease * 0.16 - eyeCrease * 0.12 + grain * 0.035);
      col.rgb = mix(col.rgb, blankSkin, half(blank));
    }
  }

  half lum = dot(col.rgb, half3(0.299, 0.587, 0.114));
  float bgDarken = mix(0.62, 1.0, smoothstep(2.15, 0.85, fDist));

  if (mode > 0.5 && mode < 1.5) {
    // Pale corpse desaturation + crushed ominous shadows
    half3 pale = mix(col.rgb, half3(lum * 0.94, lum * 0.93, lum * 0.90), half(skinMask * 0.72));
    pale = pow(max(pale, half3(0.001)), half3(1.0 + skinMask * 0.15));
    col.rgb = pale * half(bgDarken);
  } else if (mode >= 1.5 && mode < 2.5) {
    // Cold sickly high-contrast psychological horror tint
    half3 cold = mix(col.rgb, half3(lum * 0.86, lum * 0.94, lum * 0.98), half(skinMask * 0.68));
    cold = (cold - half3(0.5)) * half(1.0 + skinMask * 0.24) + half3(0.5);
    col.rgb = clamp(cold, half3(0.0), half3(1.0)) * half(bgDarken * 0.94);
  } else if (mode >= 2.5 && mode < 3.5) {
    // Deathly pale moonlight ash tone + dark haunted surround
    half3 wraith = mix(col.rgb, half3(lum * 0.84, lum * 0.95, lum * 1.05), half(skinMask * 0.78));
    wraith = mix(wraith, wraith * wraith * half(1.42), half(skinMask * 0.34));
    col.rgb = clamp(wraith, half3(0.0), half3(1.0)) * half(mix(0.48, 1.0, smoothstep(1.95, 0.78, fDist)));
  } else if (mode >= 3.5 && mode < 4.5) {
    // Infernal red skin, crushed blacks, burning surround
    half3 demon = mix(col.rgb, half3(lum * 1.32, lum * 0.34, lum * 0.22), half(skinMask * 0.74));
    demon = (demon - half3(0.45)) * half(1.0 + skinMask * 0.35) + half3(0.45);
    half3 ember = half3(0.2, 0.02, 0.0) * half((1.0 - skinMask) * 0.35);
    col.rgb = clamp(demon * half(bgDarken * 0.9) + ember, half3(0.0), half3(1.0));
  } else if (mode >= 4.5 && mode < 5.5) {
    // Bleached bone with deep shadows
    half3 bone = mix(col.rgb, half3(lum * 1.08, lum * 1.03, lum * 0.9), half(skinMask * 0.88));
    bone = pow(max(bone, half3(0.001)), half3(1.0 + skinMask * 0.55));
    bone = (bone - half3(0.5)) * half(1.0 + skinMask * 0.45) + half3(0.5);
    col.rgb = clamp(bone, half3(0.0), half3(1.0)) * half(mix(0.4, 1.0, smoothstep(1.9, 0.8, fDist)));
  } else if (mode >= 5.5) {
    // Waxy, bloodless skin in a dim room
    half3 wax = mix(col.rgb, half3(lum * 1.02, lum * 0.97, lum * 0.93), half(skinMask * 0.75));
    col.rgb = clamp(wax, half3(0.0), half3(1.0)) * half(bgDarken * 0.92);
  }

  return col;
}
`;
