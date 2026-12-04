export interface DisposableResource {
  dispose(): void;
}

export interface PictureLifecycleController<T extends DisposableResource> {
  mount(): void;
  present(next: T): void;
  unmount(): void;
  readonly activeCount: () => number;
}

export interface PictureLifecycleOptions<T extends DisposableResource> {
  readonly empty: T;
  readonly getCurrent: () => T;
  readonly setCurrent: (picture: T) => void;
  readonly ringSize?: number;
  readonly unmountDelayMs?: number;
  readonly scheduleTimer?: (
    fn: () => void,
    delayMs: number,
  ) => ReturnType<typeof setTimeout>;
  readonly cancelTimer?: (id: ReturnType<typeof setTimeout>) => void;
}

function safeDispose(
  resource: DisposableResource | null | undefined,
  disposed: WeakSet<DisposableResource>,
): void {
  if (!resource || disposed.has(resource)) return;
  disposed.add(resource);
  try {
    resource.dispose();
  } catch {
    // Ignore native objects already reclaimed by JSI/GC.
  }
}

/**
 * Coordinates SkPicture handoff between the JS thread and Skia's UI thread.
 * Reanimated SharedValue updates apply asynchronously on the UI thread, so
 * disposing the previous picture immediately causes
 * "Attempted to access a disposed object." on Android. Keeping a small
 * retirement ring and deferring unmount disposal eliminates that race.
 */
export function createPictureLifecycleController<T extends DisposableResource>({
  empty,
  getCurrent,
  setCurrent,
  ringSize = 3,
  unmountDelayMs = 250,
  scheduleTimer = setTimeout,
  cancelTimer = clearTimeout,
}: PictureLifecycleOptions<T>): PictureLifecycleController<T> {
  const safeRingSize = Math.max(2, Math.floor(ringSize));
  const retiredQueue: T[] = [];
  const disposed = new WeakSet<DisposableResource>();
  let mounted = true;
  let cleanupTimer: ReturnType<typeof setTimeout> | null = null;

  return {
    mount() {
      // React's development effect replay must cancel the pending teardown.
      if (cleanupTimer !== null) {
        cancelTimer(cleanupTimer);
        cleanupTimer = null;
      }
      mounted = true;
    },
    present(next: T) {
      if (!mounted) {
        if (next !== empty) safeDispose(next, disposed);
        return;
      }
      const prev = getCurrent();
      setCurrent(next);
      if (prev && prev !== empty && prev !== next) {
        retiredQueue.push(prev);
        while (retiredQueue.length > safeRingSize) {
          const oldest = retiredQueue.shift();
          if (oldest && oldest !== empty) {
            safeDispose(oldest, disposed);
          }
        }
      }
    },

    unmount() {
      if (!mounted) return;
      mounted = false;
      const current = getCurrent();
      setCurrent(empty);
      if (current && current !== empty) {
        retiredQueue.push(current);
      }
      if (cleanupTimer !== null) {
        cancelTimer(cleanupTimer);
      }
      cleanupTimer = scheduleTimer(() => {
        cleanupTimer = null;
        if (mounted) return;
        while (retiredQueue.length > 0) {
          const pic = retiredQueue.shift();
          if (pic && pic !== empty) {
            safeDispose(pic, disposed);
          }
        }
        safeDispose(empty, disposed);
      }, unmountDelayMs);
    },

    activeCount() {
      return retiredQueue.length;
    },
  };
}
