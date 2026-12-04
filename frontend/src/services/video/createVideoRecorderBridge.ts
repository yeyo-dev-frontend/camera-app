import type { VideoRecordResult } from "../../types/camera";

export interface NativeRecorderLike {
  startRecording(
    onFinished: (path: string) => void,
    onError: (error: unknown) => void,
  ): Promise<void>;
  stopRecording(): Promise<void>;
  dispose?(): void;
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
  completed: boolean;
  pendingNativeCalls: number;
  released: boolean;
}

function releaseCompletedRecorder(task: ActiveRecordingTask): void {
  if (!task.completed || task.pendingNativeCalls || task.released) return;
  task.released = true;
  // Do not cancel here: cancellation would delete the completed video before
  // the export/gallery pipeline has had a chance to copy it.
  try {
    task.recorder?.dispose?.();
  } catch {
    // Cleanup must not turn a successfully finalized recording into an error.
  }
  task.recorder = null;
  task.reject = null;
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
        completed: false,
        pendingNativeCalls: 1,
        released: false,
      };
      recording = task;
      return new Promise<VideoRecordResult>((resolve, reject) => {
        task.reject = reject;
        const finish = (error: unknown, path: string | null = null) => {
          if (recording !== task) return;
          recording = null;
          task.completed = true;
          if (error || !path)
            reject(error ?? new Error("La grabación no generó un archivo."));
          else
            resolve({
              uri: path.startsWith("file://") ? path : `file://${path}`,
            });
          releaseCompletedRecorder(task);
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
          } finally {
            task.pendingNativeCalls -= 1;
            releaseCompletedRecorder(task);
          }
        })();
      });
    },
    async stopRecording() {
      const task = recording;
      if (!task || task.stopRequested) return;
      task.stopRequested = true;
      if (task.started && task.recorder) {
        task.pendingNativeCalls += 1;
        try {
          await task.recorder.stopRecording();
        } catch (error) {
          if (recording === task) {
            recording = null;
            task.completed = true;
            task.reject?.(error);
          }
        } finally {
          task.pendingNativeCalls -= 1;
          releaseCompletedRecorder(task);
        }
      }
    },
  };
}
