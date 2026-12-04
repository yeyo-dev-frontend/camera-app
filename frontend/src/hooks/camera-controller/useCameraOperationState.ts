import { useCallback, useState, type RefObject } from "react";
import type { CameraRuntimeSnapshot } from "../../types/camera";
import type { CapturePhase } from "../../types/capture";

// Update guards immediately, before React commits: rapid taps cannot start two jobs.
export function useCameraOperationState(
  runtimeRef: RefObject<CameraRuntimeSnapshot>,
) {
  const [isBusy, updateBusy] = useState(false);
  const [isRecording, updateRecording] = useState(false);
  const [capturePhase, setCapturePhase] = useState<CapturePhase>("idle");
  const setIsBusy = useCallback(
    (value: boolean) => {
      runtimeRef.current.isBusy = value;
      updateBusy(value);
    },
    [runtimeRef],
  );
  const setIsRecording = useCallback(
    (value: boolean) => {
      runtimeRef.current.isRecording = value;
      updateRecording(value);
    },
    [runtimeRef],
  );
  return {
    isBusy,
    isRecording,
    capturePhase,
    setIsBusy,
    setIsRecording,
    setCapturePhase,
  };
}
