export type ParanormalEntityId =
  | "watcher_shoulder"
  | "doorway_lurker"
  | "passing_wraith"
  | "tall_shadow_man"
  | "ceiling_crawler"
  | "reaching_hands"
  | "bloody_handprint";

export type ShotFraming = "selfie" | "portrait" | "scene" | "panoramic";

export type EntityAnchorSide = "left" | "right" | "top" | "background";

export interface SceneLuminanceMap {
  readonly leftDarkness: number;
  readonly rightDarkness: number;
  readonly topDarkness: number;
  readonly overallBrightness: number;
  readonly darkestX: number;
  readonly darkestY: number;
}

export interface ParanormalEntityPlacement {
  readonly entityId: ParanormalEntityId;
  readonly shotFraming: ShotFraming;
  readonly side: EntityAnchorSide;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly flipX: boolean;
  readonly rotationDeg: number;
  readonly opacity: number;
  readonly blurSigma: number;
  readonly ambientMistOpacity?: number;
}

export interface CapturedEntityMetadata {
  readonly entityId: ParanormalEntityId;
  readonly shotFraming: ShotFraming;
  readonly side: EntityAnchorSide;
}
