import { CARD_MARGIN, PHOTO_FRAME_RECT } from "./horrorCardTypes.ts";

export interface BloodDripSpec {
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly width: number;
}

export interface BloodSplatterSpec {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly alpha: number;
}

export interface BloodPoolStripSpec {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly thickness: number;
}

export const BLOOD_POOL_STRIPS: readonly BloodPoolStripSpec[] = [
  { x: 36, y: CARD_MARGIN, width: 168, thickness: 9 },
  { x: 430, y: CARD_MARGIN, width: 220, thickness: 7 },
  { x: 874, y: CARD_MARGIN, width: 170, thickness: 9 },
  {
    x: PHOTO_FRAME_RECT.x + 6,
    y: PHOTO_FRAME_RECT.y,
    width: 118,
    thickness: 7,
  },
  {
    x: PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width - 124,
    y: PHOTO_FRAME_RECT.y,
    width: 118,
    thickness: 7,
  },
  { x: 88, y: 1100, width: 132, thickness: 6 },
  { x: 862, y: 1438, width: 128, thickness: 6 },
];

export const TOP_BORDER_BLOOD_DRIPS: readonly BloodDripSpec[] = [
  { x: 48, y: CARD_MARGIN, length: 134, width: 16 },
  { x: 68, y: CARD_MARGIN, length: 64, width: 10 },
  { x: 96, y: CARD_MARGIN, length: 38, width: 8 },
  { x: 158, y: CARD_MARGIN, length: 28, width: 7 },
  { x: 458, y: CARD_MARGIN, length: 58, width: 11 },
  { x: 482, y: CARD_MARGIN, length: 34, width: 8 },
  { x: 602, y: CARD_MARGIN, length: 44, width: 9 },
  { x: 924, y: CARD_MARGIN, length: 36, width: 8 },
  { x: 998, y: CARD_MARGIN, length: 82, width: 11 },
  { x: 1020, y: CARD_MARGIN, length: 156, width: 17 },
  { x: 1038, y: CARD_MARGIN, length: 74, width: 10 },
];

export const PHOTO_FRAME_BLOOD_DRIPS: readonly BloodDripSpec[] = [
  { x: PHOTO_FRAME_RECT.x + 20, y: PHOTO_FRAME_RECT.y, length: 68, width: 12 },
  { x: PHOTO_FRAME_RECT.x + 42, y: PHOTO_FRAME_RECT.y, length: 40, width: 8 },
  { x: PHOTO_FRAME_RECT.x + 62, y: PHOTO_FRAME_RECT.y, length: 22, width: 6 },
  {
    x: PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width - 52,
    y: PHOTO_FRAME_RECT.y,
    length: 32,
    width: 7,
  },
  {
    x: PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width - 28,
    y: PHOTO_FRAME_RECT.y,
    length: 76,
    width: 13,
  },
  {
    x: PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width - 12,
    y: PHOTO_FRAME_RECT.y,
    length: 46,
    width: 8,
  },
  {
    x: PHOTO_FRAME_RECT.x + 114,
    y: PHOTO_FRAME_RECT.y + PHOTO_FRAME_RECT.height,
    length: 30,
    width: 8,
  },
  {
    x: PHOTO_FRAME_RECT.x + PHOTO_FRAME_RECT.width - 88,
    y: PHOTO_FRAME_RECT.y + PHOTO_FRAME_RECT.height,
    length: 38,
    width: 9,
  },
  { x: 116, y: 1100, length: 28, width: 8 },
  { x: 138, y: 1100, length: 18, width: 6 },
  { x: 938, y: 1438, length: 34, width: 9 },
  { x: 960, y: 1438, length: 20, width: 6 },
];

export const BLOOD_SPLATTERS: readonly BloodSplatterSpec[] = [
  { x: 48, y: 142, r: 6.2, alpha: 0.82 },
  { x: 64, y: 162, r: 3.6, alpha: 0.68 },
  { x: 38, y: 176, r: 2.8, alpha: 0.58 },
  { x: 1018, y: 166, r: 6.8, alpha: 0.84 },
  { x: 1034, y: 186, r: 3.8, alpha: 0.68 },
  { x: 996, y: 194, r: 2.8, alpha: 0.6 },
  { x: 60, y: 974, r: 7.4, alpha: 0.78 },
  { x: 48, y: 994, r: 3.9, alpha: 0.66 },
  { x: 76, y: 988, r: 2.4, alpha: 0.52 },
  { x: 1022, y: 968, r: 7.8, alpha: 0.78 },
  { x: 1036, y: 994, r: 4.1, alpha: 0.62 },
  { x: 54, y: 1122, r: 5.0, alpha: 0.68 },
  { x: 1028, y: 1288, r: 5.6, alpha: 0.72 },
  { x: 56, y: 1492, r: 5.8, alpha: 0.74 },
  { x: 74, y: 1510, r: 3.1, alpha: 0.6 },
  { x: 1018, y: 1484, r: 6.8, alpha: 0.76 },
  { x: 1002, y: 1508, r: 3.4, alpha: 0.6 },
];
