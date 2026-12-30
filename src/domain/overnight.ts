import type { Shift } from "./model.ts";
export function overnight(t: Shift): Shift {
  const next = (n: number) => (n < t.start ? n + 1440 : n);
  return {
    ...t,
    end: next(t.end),
    pause: t.pause ? [next(t.pause[0]), next(t.pause[1])] : null,
  };
}
