import {
  type State,
  type Log,
  baseSeconds,
  paidMinutes,
  standard,
  key,
  local,
  offset,
  isWorkday,
  original,
  calculate,
  addExpense,
  editExpense,
} from "./model.ts";
export function minutesText(n: number) {
  const m = Math.ceil(n - 1e-9);
  return m < 60
    ? m + "분"
    : Math.floor(m / 60) + "시간" + (m % 60 ? " " + (m % 60) + "분" : "");
}
export function labor(l: Log, cost: number) {
  return (
    (cost *
      baseSeconds(
        l.rate ?? "monthly",
        l.days,
        l.regular ?? l.shift ?? standard,
      )) /
    (60 * l.salary)
  );
}
export function buy(l: Log, name: string, amount: number, replace: boolean) {
  const i = (l.labels ?? original).indexOf(name.trim() || "기타");
  if (!Number.isInteger(amount) || amount < 1 || amount > 999999)
    throw Error("1~999,999원을 입력하세요.");
  return replace && i >= 0
    ? editExpense(l, i, amount)
    : addExpense(l, name, amount);
}
export function monthStart(date: string, delta = 0) {
  const first = local(date);
  first.setMonth(first.getMonth() + delta, 1);
  return key(first);
}

export function month(s: State, date: string) {
  const start = monthStart(date);
  const end = monthStart(start, 1);
  const dates: string[] = [];
  for (let day = start; day < end; day = offset(day, 1)) dates.push(day);
  const report = summarize(s, dates);
  return {
    ...report,
    average: report.count ? Math.round(report.cost / report.count) : null,
    items: report.items.sort((a, b) => b.cost - a.cost),
  };
}

export function week(s: State, date: string) {
  const start = offset(date, -((local(date).getDay() + 6) % 7));
  const dates = Array.from({ length: 7 }, (_, i) => offset(start, i));
  return summarize(s, dates);
}

function summarize(s: State, dates: string[]) {
  const start = dates[0];
  const days: { date: string; cost: number; time: number }[] = [];
  const map = new Map<string, { name: string; cost: number; time: number }>();
  let cost = 0,
    time = 0,
    net = 0,
    count = 0,
    worked = 0;
  for (const k of dates) {
    const l = s.logs[k];
    if (!l?.done || s.leave?.[k] || !isWorkday(s, k)) continue;
    const v = calculate(l, 0);
    count++;
    net += v.end;
    cost += v.cost;
    const duration = labor(l, v.cost);
    days.push({ date: k, cost: v.cost, time: duration });
    time += duration;
    worked += paidMinutes(l.shift ?? standard);
    l.costs.forEach((x, i) => {
      if (!x) return;
      const name = (l.labels ?? original)[i] || "기타";
      const r = map.get(name) ?? { name, cost: 0, time: 0 };
      r.cost += x;
      r.time += labor(l, x);
      map.set(name, r);
    });
  }
  return {
    days,
    dates,
    start,
    cost,
    time,
    net,
    count,
    worked,
    items: [...map.values()].sort((a, b) => b.time - a.time),
  };
}

export function recentAmounts(logs: State["logs"]) {
  const amounts = new Set<number>();
  const days = Object.keys(logs).sort();
  for (let i = days.length - 1; i >= 0; i--) {
    for (const amount of logs[days[i]].costs) {
      if (amount > 0) amounts.add(amount);
      if (amounts.size === 3) return [...amounts];
    }
  }
  return [...amounts];
}
