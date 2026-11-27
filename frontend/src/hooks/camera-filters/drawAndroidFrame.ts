import {
  AlphaType,
  ColorType,
  Skia,
  type SkCanvas,
  type SkImage,
  type SkPicture,
} from "@shopify/react-native-skia";
import type { Frame } from "react-native-vision-camera";
import { scheduleOnRN, type Synchronizable } from "react-native-worklets";

export interface AndroidFrameLayout {
  readonly width: number;
  readonly height: number;
}

export interface FrameDrawContext {
  readonly canvas: SkCanvas;
  readonly frameTexture: SkImage;
}

export type FrameRenderCallback = (
  frame: Frame,
  render: (draw: (ctx: FrameDrawContext) => void) => void,
) => void;

export function drawAndroidFrame(
  frame: Frame,
  layout: AndroidFrameLayout,
  renderFrame: FrameRenderCallback,
  pending: Synchronizable<boolean>,
  present: (picture: SkPicture) => void,
): void {
  "worklet";
  renderFrame(frame, (draw) => {
    const plane = frame.getPlanes()[0];
    const data = Skia.Data.fromBytes(new Uint8Array(plane.getPixelBuffer()));
    const recorder = Skia.PictureRecorder();
    const boundsRect = Skia.XYWHRect(0, 0, layout.width, layout.height);
    let image: SkImage | null = null;
    try {
      const info = {
        width: frame.width,
        height: frame.height,
        colorType: ColorType.RGBA_8888,
        alphaType: AlphaType.Opaque,
      };
      image = Skia.Image.MakeImage(info, data, plane.bytesPerRow);
      if (!image) throw new Error("No se pudo leer el fotograma RGBA.");
      const canvas = recorder.beginRecording(boundsRect);
      const side =
        frame.orientation === "left" || frame.orientation === "right";
      const w = side ? frame.height : frame.width;
      const h = side ? frame.width : frame.height;
      const scale = Math.max(layout.width / w, layout.height / h);
      canvas.translate(
        (layout.width - w * scale) / 2,
        (layout.height - h * scale) / 2,
      );
      canvas.scale(scale, scale);
      draw({
        canvas,
        frameTexture: image,
      });
      const next = recorder.finishRecordingAsPicture();
      pending.setBlocking(true);
      scheduleOnRN(present, next);
    } finally {
      [boundsRect, image, recorder, data].forEach((r) => r?.dispose());
    }
  });
}
