import type { VideoRecordResult } from "../../types/camera";

export interface NativeRecorderLike {
  startRecording(
    onFinished: (path: string) => void,
    onError: (error: unknown) => void,
  ): Promise<void>;
  stopRecording(): Promise<void>;
}

export interface VideoRecorderBridge {
  recordAsync(): Promise<VideoRecordResult>;
  stopRecording(): Promise<void>;
}

interface ActiveRecordingTask {
  recorder: NativeRecorderLike | null;
  started: boolean;
  stopRequested: boolean;
  reject: ((reason?: unknown) => void) | null;
}

// Adapt Vision Camera's callbacks to the existing recordAsync/stopRecording flow.
export function createVideoRecorderBridge(
  createRecorder: () => Promise<NativeRecorderLike>,
): VideoRecorderBridge {
  let recording: ActiveRecordingTask | null = null;
  return {
    recordAsync() {
      if (recording)
        return Promise.reject(new Error("Ya hay una grabación activa."));
      const task: ActiveRecordingTask = {
        recorder: null,
        started: false,
        stopRequested: false,
        reject: null,
      };
      recording = task;
      return new Promise<VideoRecordResult>((resolve, reject) => {
        task.reject = reject;
        const finish = (error: unknown, path: string | null = null) => {
          if (recording !== task) return;
          recording = null;
          if (error || !path) reject(error);
          else
            resolve({
              uri: path.startsWith("file://") ? path : `file://${path}`,
            });
        };
        (async () => {
          try {
            task.recorder = await createRecorder();
            await task.recorder.startRecording(
              (path) => finish(null, path),
              (error) => finish(error),
            );
            task.started = true;
            if (task.stopRequested && recording === task)
              await task.recorder.stopRecording();
          } catch (error) {
            finish(error);
          }
        })();
      });
    },
    async stopRecording() {
      const task = recording;
      if (!task || task.stopRequested) return;
      task.stopRequested = true;
      if (task.started && task.recorder) {
        try {
          await task.recorder.stopRecording();
        } catch (error) {
          if (recording === task) {
            recording = null;
            task.reject?.(error);
          }
        }
      }
    },
  };
}
