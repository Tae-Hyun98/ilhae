import {
  type State,
  type Log,
  baseSeconds,
  paidMinutes,
  standard,
  local,
  offset,
  weekday,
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
export function week(s: State, date: string) {
  const start = offset(date, -((local(date).getDay() + 6) % 7));
  const dates = Array.from({ length: 7 }, (_, i) => offset(start, i));
  const map = new Map<string, { name: string; cost: number; time: number }>();
  let cost = 0,
    time = 0,
    net = 0,
    count = 0,
    worked = 0;
  for (const k of dates) {
    const l = s.logs[k];
    if (!l?.done || !(s.schedule[k] ?? weekday(k))) continue;
    const v = calculate(l, 0);
    count++;
    net += v.end;
    cost += v.cost;
    time += labor(l, v.cost);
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
