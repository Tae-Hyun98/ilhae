export const exitWindow = 2000;

export function createExitGuard() {
  let armedAt: number | null = null;
  return {
    cancel() { armedAt = null; },
    press(now: number) {
      const exit = armedAt !== null && now >= armedAt && now - armedAt < exitWindow;
      armedAt = exit ? null : now;
      return exit;
    },
  };
}

// Each successful write invalidates handlers from the preceding UI state.
export function createWriteGate() {
  let version = 0;
  let busy = false;
  return {
    version: () => version,
    run(expected: number, write: () => void) {
      if (busy || expected !== version) return false;
      busy = true;
      try {
        write();
        version++;
        return true;
      } finally {
        busy = false;
      }
    },
  };
}
