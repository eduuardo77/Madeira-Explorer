/**
 * A result kept only while the files it stands for are still there.
 *
 * The map files live in the cache, which the system may empty at any moment,
 * also under a running app. Remembering "copied" for the life of the process
 * was wrong on a phone that records for days (T-370). Pure: `mapAssets.ts`
 * brings the real files.
 */

export type KeptFile = {
  /** The file's size now, or null when it is not there. */
  sizeNow(): number | null;
};

export function keptWhileIntact<T>(make: () => Promise<{ value: T; files: readonly KeptFile[] }>): () => Promise<T> {
  let kept: { value: T; files: { file: KeptFile; size: number | null }[] } | null = null;
  let making: Promise<T> | null = null;

  return () => {
    // Two callers at once must not copy onto the same file.
    if (making !== null) return making;
    if (kept !== null && kept.files.every(({ file, size }) => size !== null && file.sizeNow() === size)) {
      return Promise.resolve(kept.value);
    }
    kept = null;
    making = make()
      .then(({ value, files }) => {
        kept = { value, files: files.map((file) => ({ file, size: file.sizeNow() })) };
        return value;
      })
      .finally(() => {
        making = null;
      });
    return making;
  };
}
