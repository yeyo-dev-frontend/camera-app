export interface DeferredDisposal {
  readonly isActive: () => boolean;
  readonly activate: () => void;
  readonly deactivate: () => void;
}

/** Keeps native outputs alive until CameraX has detached, including effect replay. */
export function createDeferredDisposal(
  dispose: () => void,
  delayMs: number,
  schedule = setTimeout,
  cancel = clearTimeout,
): DeferredDisposal {
  let active = false;
  let disposed = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  return {
    isActive: () => active && !disposed,
    activate() {
      if (disposed) return;
      if (timer !== null) cancel(timer);
      timer = null;
      active = true;
    },
    deactivate() {
      active = false;
      if (timer !== null || disposed) return;
      timer = schedule(() => {
        timer = null;
        if (active || disposed) return;
        disposed = true;
        dispose();
      }, delayMs);
    },
  };
}
