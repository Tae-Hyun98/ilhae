import { calculate, logFor, weekday, type State } from "./model.ts";
import { month } from "./insights.ts";

export function validBudget(value: number) {
  return Number.isInteger(value) && value > 0 && value <= 999999999;
}

export function withBudget(s: State, period: string, value: number | null): State {
  const budgets = { ...s.budgets };
  if (value === null) delete budgets[period];
  else {
    if (!validBudget(value)) throw Error("예산 금액을 확인해 주세요.");
    budgets[period] = value;
  }
  return { ...s, budgets };
}

export function budgetSummary(s: State, report: ReturnType<typeof month>, today: string) {
  const limit = s.budgets?.[report.start.slice(0, 7)];
  if (!limit) return null;
  const remaining = limit - report.cost;
  const open = report.dates.filter((d) =>
    (s.schedule[d] ?? weekday(d)) && !s.leave?.[d] && !s.logs[d]?.done
  );
  const days = open.filter((d) => d >= today).length;
  return {
    limit,
    remaining,
    days,
    pending: open.length - days,
    daily: days ? Math.floor(Math.max(0, remaining) / days) : null,
    percent: Math.floor(report.cost * 100 / limit),
  };
}

// Include the selected day exactly once, as if settled at its current cost.
export function purchaseBaseline(s: State, day: string) {
  const limit = s.budgets?.[day.slice(0, 7)];
  if (!limit || s.leave?.[day] || !(s.schedule[day] ?? weekday(day))) return null;
  const report = month(s, day);
  const log = logFor(s, day);
  const cost = calculate(log, 0).cost;
  const otherDays = report.cost - (log.done ? cost : 0);
  return { limit, before: limit - otherDays - cost, cost };
}
