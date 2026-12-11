import type { SkImage } from "@shopify/react-native-skia";

export type FaceEffectMode =
  "off" | "possessed" | "smile" | "wraith" | "demon" | "skull" | "faceless";
export type ActiveFaceEffectMode = Exclude<FaceEffectMode, "off">;

export interface NormalizedPoint {
  readonly x: number;
  readonly y: number;
}

export interface NormalizedBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface DetectedFaceMouth {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly openness: number;
}

export interface DetectedFaceLandmarks {
  readonly bounds: NormalizedBox;
  readonly leftEye: NormalizedPoint;
  readonly rightEye: NormalizedPoint;
  readonly mouth: DetectedFaceMouth;
  readonly rollAngle: number;
  readonly eyesClosed: boolean;
  readonly confidence: number;
  readonly faceContour?: readonly NormalizedPoint[];
  readonly leftEyeContour?: readonly NormalizedPoint[];
  readonly rightEyeContour?: readonly NormalizedPoint[];
  readonly mouthInnerContour?: readonly NormalizedPoint[];
}

export interface MlKitPointLike {
  readonly x: number;
  readonly y: number;
}

export interface MlKitFaceLike {
  readonly bounds: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly landmarks?: {
    readonly LEFT_EYE?: MlKitPointLike;
    readonly RIGHT_EYE?: MlKitPointLike;
    readonly MOUTH_LEFT?: MlKitPointLike;
    readonly MOUTH_RIGHT?: MlKitPointLike;
    readonly MOUTH_BOTTOM?: MlKitPointLike;
  };
  readonly contours?: {
    readonly FACE?: readonly MlKitPointLike[];
    readonly LEFT_EYE?: readonly MlKitPointLike[];
    readonly RIGHT_EYE?: readonly MlKitPointLike[];
    readonly UPPER_LIP_TOP?: readonly MlKitPointLike[];
    readonly UPPER_LIP_BOTTOM?: readonly MlKitPointLike[];
    readonly LOWER_LIP_TOP?: readonly MlKitPointLike[];
    readonly LOWER_LIP_BOTTOM?: readonly MlKitPointLike[];
  };
  readonly leftEyeOpenProbability?: number;
  readonly rightEyeOpenProbability?: number;
  readonly smilingProbability?: number;
  readonly rollAngle: number;
  readonly frameWidth: number;
  readonly frameHeight: number;
}

export interface NormalizeMlKitFaceOptions {
  readonly mirrorX?: boolean;
  readonly rotation?: 0 | 90 | -90 | 180;
}

export interface FaceHorrorTextures {
  readonly possessed?: SkImage | null;
  readonly smile?: SkImage | null;
  readonly wraith?: SkImage | null;
}

export interface FaceEffectRenderOptions {
  readonly phase?: number;
  readonly textures?: FaceHorrorTextures | null;
}
