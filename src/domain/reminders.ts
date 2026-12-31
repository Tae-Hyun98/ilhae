import { type State, key, local, offset, weekday, standard } from "./model.ts";
export type Preferences = { start: boolean; end: boolean };
export type Kind = keyof Preferences;
export type Reminder = { id: string; day: string; kind: Kind; at: number };
export const prefix = "workleft.shift.v1.";
export const disabled: Preferences = { start: false, end: false };
export function planReminders(s: State, p: Preferences, now: Date): Reminder[] {
  const items: Reminder[] = [];
  if (s.onboarding || (!p.start && !p.end)) return items;
  const today = key(now);
  // Include an overnight shift that started yesterday.
  for (let i = -1; i < 28; i++) {
    const day = offset(today, i);
    if (
      !(s.schedule[day] ?? weekday(day)) ||
      s.leave?.[day] ||
      s.logs[day]?.done
    )
      continue;
    const t = s.logs[day]?.shift ?? s.shift ?? standard;
    for (const kind of ["start", "end"] as const) {
      if (!p[kind]) continue;
      const time = local(day);
      time.setHours(0, t[kind], 0, 0);
      const at = time.getTime();
      if (at > now.getTime())
        items.push({ day, kind, at, id: prefix + day + "." + kind + "." + at });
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
  const m = /^(\d{4}-\d{2}-\d{2})\.(start|end)\.(\d+)$/.exec(
    id.slice(prefix.length),
  );
  if (!m || key(local(m[1])) !== m[1]) return null;
  return { day: m[1], kind: m[2] as Kind };
}
