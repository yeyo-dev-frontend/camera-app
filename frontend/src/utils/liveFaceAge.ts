/**
 * Longest time between the shutter tap and the actual capture for which the
 * face seen at the tap still counts as current. Countdown timers exceed it.
 */
export const LIVE_FACE_TAP_GRACE_MS = 1500;

/**
 * How old the live face is, from the user's point of view, when the photo is
 * taken.
 *
 * Preparing a capture re-renders the screen, and live detections reach JS
 * only when the JS thread is free, so at the shutter the newest one can look
 * over a second old even though the camera kept tracking the face. Measure
 * from the tap instead, unless a detection arrived after it (then use that
 * one) or the shutter fired too long after the tap (countdown).
 */
export function resolveLiveFaceAgeMs(
  updatedAt: number,
  requestedAt: number | undefined,
  now: number,
): number {
  if (!(updatedAt > 0)) return Number.POSITIVE_INFINITY;
  const atShutter = Math.max(0, now - updatedAt);
  if (requestedAt === undefined || updatedAt >= requestedAt) return atShutter;
  if (now - requestedAt > LIVE_FACE_TAP_GRACE_MS) return atShutter;
  return Math.max(0, requestedAt - updatedAt);
}

/**
 * Live face coordinates share the photo's field of view (the still-detection
 * fallback already relied on this, and saved masks line up), so a detection
 * this recent describes the captured face. Reusing it skips a second ML Kit
 * pass on the still: ~1.3 s on a mid-range phone, most of it blocking JS.
 * Older detections remain a fallback if the still detection finds nothing.
 */
export const LIVE_FACE_REUSE_MAX_AGE_MS = 600;

export function isLiveFaceFreshEnough(photo: {
  readonly liveFace?: unknown;
  readonly liveFaceAgeMs?: number;
}): boolean {
  return (
    Boolean(photo.liveFace) &&
    typeof photo.liveFaceAgeMs === "number" &&
    photo.liveFaceAgeMs >= 0 &&
    photo.liveFaceAgeMs < LIVE_FACE_REUSE_MAX_AGE_MS
  );
}
