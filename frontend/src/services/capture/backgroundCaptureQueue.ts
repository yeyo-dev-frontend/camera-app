// Serial queue for post-capture work (filters, Nightshot export, gallery save).
// The camera is released as soon as the sensor/recorder hands over the file;
// heavy work runs here one job at a time so a mid/low-end phone never decodes
// two full-resolution captures at once.

export type BackgroundJob = () => Promise<void>;
type Listener = (pending: number) => void;

export interface BackgroundCaptureQueue {
  /** Queue a job. Resolves when that job has finished (never rejects). */
  run(job: BackgroundJob): Promise<void>;
  /** Jobs queued or running. */
  pending(): number;
  /** True when one more capture should wait in the foreground instead. */
  isSaturated(): boolean;
  /** Resolves once every job queued so far has finished. */
  whenIdle(): Promise<void>;
  subscribe(listener: Listener): () => void;
}

export function createBackgroundCaptureQueue(
  maxPending = 3,
  onError: (error: unknown) => void = (error) =>
    console.error("Background capture job:", error),
): BackgroundCaptureQueue {
  let tail: Promise<void> = Promise.resolve();
  let count = 0;
  const listeners = new Set<Listener>();
  const emit = () => {
    for (const listener of listeners) listener(count);
  };
  return {
    run(job) {
      count += 1;
      emit();
      const done = tail.then(async () => {
        try {
          await job();
        } catch (error) {
          onError(error);
        } finally {
          count -= 1;
          emit();
        }
      });
      tail = done;
      return done;
    },
    pending: () => count,
    isSaturated: () => count >= maxPending,
    whenIdle: () => tail,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const backgroundCaptureQueue = createBackgroundCaptureQueue();
