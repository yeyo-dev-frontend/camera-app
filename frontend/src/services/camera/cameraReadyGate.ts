// Event-driven readiness shared by camera adapters. Each waiter owns its timeout.
export function createCameraReadyGate(timeoutMs = 5000) {
  let ready = false;
  const waiters = new Set<(error?: Error) => void>();
  return {
    setReady(value: boolean) {
      ready = value;
      if (value) for (const finish of [...waiters]) finish();
    },
    wait(): Promise<void> {
      if (ready) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const finish = (error?: Error) => {
          clearTimeout(timer);
          waiters.delete(finish);
          if (error) reject(error);
          else resolve();
        };
        const timer = setTimeout(
          () => finish(new Error("La cámara todavía no está lista.")),
          timeoutMs,
        );
        waiters.add(finish);
      });
    },
    cancel() {
      ready = false;
      for (const finish of [...waiters]) {
        finish(new Error("La sesión de cámara se cerró."));
      }
    },
  };
}
