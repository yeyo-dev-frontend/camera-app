export interface EvidenceCardLease {
  readonly uri: string;
  release(): void;
}

interface CardEntry {
  readonly key: string;
  uri: string | null;
  pending: Promise<string> | null;
  users: number;
  retired: boolean;
}

/** One generated file per selection; consumers retain it until sharing/save completes. */
export function createEvidenceCardCache(deleteFile: (uri: string) => void) {
  let current: CardEntry | null = null;
  const cleanup = (entry: CardEntry) => {
    if (!entry.retired || entry.users || entry.pending || !entry.uri) return;
    const uri = entry.uri;
    entry.uri = null;
    deleteFile(uri);
  };
  return {
    select(key: string | null) {
      if (current?.key === key) return;
      if (current) {
        current.retired = true;
        cleanup(current);
      }
      current = key
        ? { key, uri: null, pending: null, users: 0, retired: false }
        : null;
    },
    async acquire(
      key: string,
      generate: () => Promise<string>,
    ): Promise<EvidenceCardLease | null> {
      const entry = current;
      if (!entry || entry.key !== key) return null;
      entry.users++;
      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        entry.users--;
        cleanup(entry);
      };
      try {
        if (!entry.uri) {
          entry.pending ??= Promise.resolve()
            .then(generate)
            .then((uri) => {
              entry.uri = uri;
              return uri;
            })
            .finally(() => {
              entry.pending = null;
              cleanup(entry);
            });
          await entry.pending;
        }
        if (entry.retired || !entry.uri) {
          release();
          return null;
        }
        return { uri: entry.uri, release };
      } catch (error) {
        release();
        throw error;
      }
    },
  };
}
