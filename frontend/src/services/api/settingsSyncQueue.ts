// Serialize writes so an older network response cannot overwrite a newer
// setting. While a write is in flight, combine pending changes by field.
export function createSettingsSyncQueue<T extends object, R>(
  send: (patch: T) => Promise<R>,
): (patch: T) => Promise<R | null> {
  let pending: T | null = null;
  let waiters: ((result: R | null) => void)[] = [];
  let running = false;
  async function drain() {
    if (running) return;
    running = true;
    try {
      while (pending) {
        const patch = pending;
        const batch = waiters;
        pending = null;
        waiters = [];
        let result: R | null = null;
        try {
          result = await send(patch);
        } catch {
          /* Offline: keep local state. */
        }
        for (const resolve of batch) resolve(result);
      }
    } finally {
      running = false;
    }
  }
  return (patch: T) =>
    new Promise((resolve) => {
      pending = { ...pending, ...patch };
      waiters.push(resolve);
      void drain();
    });
}
