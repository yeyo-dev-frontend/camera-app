import type { VideoQuality } from "../../types/camera";

export type { VideoQuality };

export const VIDEO_QUALITY_OPTIONS = [
  { key: "720p", label: "720p · VELOZ" },
  { key: "1080p", label: "1080p · DIABÓLICO" },
] as const;

// Vision Camera uses portrait dimensions for its standard resolution targets.
// Capture at the delivery size instead of decoding a larger file for Nightshot.
const VIDEO_PROFILES = {
  "720p": {
    targetResolution: { width: 720, height: 1280 },
    targetBitRate: 4_000_000,
    expoQuality: "720p",
  },
  "1080p": {
    targetResolution: { width: 1080, height: 1920 },
    targetBitRate: 8_000_000,
    expoQuality: "1080p",
  },
} as const;

export const VIDEO_FRAME_RATE = 30;

export function getVideoCaptureProfile(quality: VideoQuality = "1080p") {
  return VIDEO_PROFILES[quality] ?? VIDEO_PROFILES["1080p"];
}
