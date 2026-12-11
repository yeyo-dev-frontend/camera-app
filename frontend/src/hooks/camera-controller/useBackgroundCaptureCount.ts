import { useSyncExternalStore } from "react";

import { backgroundCaptureQueue } from "../../services/capture/backgroundCaptureQueue";

const subscribe = (onChange: () => void) =>
  backgroundCaptureQueue.subscribe(onChange);
const getSnapshot = () => backgroundCaptureQueue.pending();

/** Number of captures still being cursed/saved in the background. */
export function useBackgroundCaptureCount(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
