// Local development measurements only: never log media paths or image data.
export function startCaptureTimer(stage: string): () => void {
  if (!__DEV__) return () => {};
  const start = performance.now();
  return () => {
    console.info(
      `[Capture] ${stage}: ${Math.round(performance.now() - start)} ms`,
    );
  };
}

export async function measureCaptureStage<T>(
  stage: string,
  action: () => Promise<T>,
): Promise<T> {
  const finish = startCaptureTimer(stage);
  try {
    return await action();
  } finally {
    finish();
  }
}
