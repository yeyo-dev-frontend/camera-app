import { useCallback, useEffect, useState } from "react";
import { createCameraReadyGate } from "../../services/camera/cameraReadyGate";

export function useCameraReadyState() {
  const [cameraReady, setCameraReady] = useState(false);
  const [gate] = useState(createCameraReadyGate);
  useEffect(() => () => gate.cancel(), [gate]);
  const onCameraReadyChange = useCallback(
    (ready: boolean) => {
      gate.setReady(ready);
      setCameraReady(ready);
    },
    [gate],
  );
  return { cameraReady, onCameraReadyChange, waitForCamera: gate.wait };
}
