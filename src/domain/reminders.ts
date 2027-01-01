import { type State, key, local, offset, isWorkday, standard } from "./model.ts";
export const minutes = [0, 10, 30] as const;
export type Minutes = (typeof minutes)[number];
export function validMinutes(value: unknown): Minutes {
  return minutes.find((m) => m === value) ?? 0;
}
export type Preferences = {
  start: boolean;
  end: boolean;
  before?: Minutes;
  after?: Minutes;
};
export type Kind = "start" | "end";
export type Reminder = { id: string; day: string; kind: Kind; at: number };
export const prefix = "workleft.shift.v1.";
export const initialAlerts: Preferences = { start: true, end: true, before: 30, after: 0 };
export const disabled: Preferences = { start: false, end: false };
export function planReminders(s: State, p: Preferences, now: Date): Reminder[] {
  const items: Reminder[] = [];
  if (s.onboarding || (!p.start && !p.end)) return items;
  const today = key(now);
  // A delayed overnight reminder can cross a second midnight.
  for (let i = -2; i < 28; i++) {
    const day = offset(today, i);
    if (
      !isWorkday(s, day) ||
      s.leave?.[day] ||
      s.logs[day]?.done
    )
      continue;
    const t = s.logs[day]?.shift ?? s.shift ?? standard;
    for (const kind of ["start", "end"] as const) {
      if (!p[kind]) continue;
      const time = local(day);
      time.setHours(0, t[kind], 0, 0);
      const delta = kind === "start" ? -(p.before ?? 0) : (p.after ?? 0);
      const at = time.getTime() + delta * 60_000;
      if (at > now.getTime())
        items.push({ day, kind, at, id: prefix + day + "." + kind + "." + at + ".copy2" });
    }
  }
  return items.sort((a, b) => a.at - b.at);
}
export function changes(ids: string[], plan: Reminder[]) {
  const wanted = new Set(plan.map((x) => x.id)),
    existing = new Set(ids);
  return {
    remove: ids.filter((id) => id.startsWith(prefix) && !wanted.has(id)),
    add: plan.filter((x) => !existing.has(x.id)),
  };
}
export function clicked(id: string) {
  if (!id.startsWith(prefix)) return null;
  const m = /^(\d{4}-\d{2}-\d{2})\.(start|end)\.(\d+)(?:\.copy2)?$/.exec(
    id.slice(prefix.length),
  );
  if (!m || key(local(m[1])) !== m[1]) return null;
  return { day: m[1], kind: m[2] as Kind };
}
