import {
  FilterMode,
  MipmapMode,
  Skia,
  type SkCanvas,
  type SkImage,
} from "@shopify/react-native-skia";

export function drawParanormalOverlay(
  canvas: SkCanvas,
  image: SkImage | null | undefined,
  width: number,
  height: number,
): void {
  "worklet";
  if (!image) return;
  const handW = Math.round(width * 0.34);
  const handH = Math.round(
    (handW * image.height()) / Math.max(1, image.width()),
  );
  const paint = Skia.Paint();
  const src = Skia.XYWHRect(0, 0, image.width(), image.height());
  const dst = Skia.XYWHRect(
    Math.round(width - handW * 0.91),
    Math.round(height * 0.25),
    handW,
    handH,
  );
  try {
    paint.setAlphaf(0.62);
    canvas.drawImageRectOptions(
      image,
      src,
      dst,
      FilterMode.Linear,
      MipmapMode.None,
      paint,
    );
  } finally {
    src.dispose();
    dst.dispose();
    paint.dispose();
  }
}
