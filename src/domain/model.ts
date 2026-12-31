import { holiday } from "./holidays.ts";
export const pad = (n: number) => String(n).padStart(2, "0");
export const key = (d: Date) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export const local = (s: string) => new Date(s + "T12:00:00");
export function offset(s: string, n: number) {
  let d = local(s);
  d.setDate(d.getDate() + n);
  return key(d);
}
export const dateLabel = (s: string) => {
  let d = local(s);
  return (
    d.getMonth() +
    1 +
    "월 " +
    d.getDate() +
    "일 " +
    "일월화수목금토"[d.getDay()] +
    "요일"
  );
};
export const weekday = (s: string) => local(s).getDay() % 6 !== 0;
export const defaultWorkday = (day: string) => weekday(day) && !holiday(day);
export function isWorkday(s: State, day: string, schedule = s.schedule) {
  // Preserve existing weekday snapshots created before holiday defaults.
  return schedule[day] ?? (!s.leave?.[day] && weekday(day) && (!!s.logs[day] || !holiday(day)));
}
export const monthDates = (m: string) =>
  Array.from(
    { length: new Date(+m.slice(0, 4), +m.slice(5), 0).getDate() },
    (_, i) => m + "-" + pad(i + 1),
  );
export const clock = (sec: number) =>
  (sec >= 86400 ? "익일 " : "") +
  pad(Math.floor(sec / 3600) % 24) +
  ":" +
  pad(Math.floor(sec / 60) % 60) +
  (sec % 60 ? ":" + pad(sec % 60) : "");

export type Shift = {
  start: number;
  end: number;
  pause: [number, number] | null;
};
export const standard: Shift = { start: 540, end: 1080, pause: [720, 780] };
export function minutes(input: string) {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(input.trim());
  if (!m || +m[1] > 23 || +m[2] > 59)
    throw Error("시간을 09:00 또는 0900처럼 입력해 주세요.");
  return +m[1] * 60 + +m[2];
}
export function paidMinutes(t: Shift) {
  if (t.start >= t.end) throw Error("출근과 퇴근 시각을 다르게 입력해 주세요.");
  if (
    t.pause &&
    (t.pause[0] <= t.start || t.pause[0] >= t.pause[1] || t.pause[1] >= t.end)
  )
    throw Error("휴게 시작과 종료를 근무시간 안에서 순서대로 입력해 주세요.");
  return t.end - t.start - (t.pause ? t.pause[1] - t.pause[0] : 0);
}

export const rates = { monthly: "월급", annual: "연봉", hourly: "시급" };
export type Rate = keyof typeof rates;
export const modes = {
  office: "사무실",
  remote: "재택",
  morning: "오전 반차",
  afternoon: "오후 반차",
  leave: "연차",
  off: "휴무",
};
export type Mode = keyof typeof modes;
export type Log = {
  rate?: Rate;
  regular?: Shift;
  mode?: Mode;
  extra?: number;
  shift?: Shift;
  labels?: string[];
  costs: number[];
  oneTime?: string[];
  done: boolean;
  remote: boolean;
  transport: number;
  salary: number;
  days: number;
};
export type State = {
  budgets?: Record<string, number>;
  theme?: "mint" | "blue" | "plum";
  rate?: Rate;
  leave?: Record<string, boolean>;
  shift?: Shift;
  onboarding?: boolean;
  schedule: Record<string, boolean>;
  logs: Record<string, Log>;
  salary: number;
  days: number;
  labels?: string[];
  base: number[];
};
export const initial: State = {
  onboarding: true,
  schedule: {},
  logs: {},
  salary: 3000000,
  days: 20,
  base: [3000, 4500, 10000, 0],
};
export const logFor = (s: State, k: string): Log =>
  s.logs[k] ?? {
    rate: s.rate ?? "monthly",
    shift: s.shift ?? standard,
    labels: s.labels?.slice() ?? original.slice(),
    costs: s.base.slice(),
    remote: false,
    transport: s.base[0],
    salary: s.salary,
    days: s.days,
    done: false,
  };

export function baseSeconds(rate: Rate, days: number, t: Shift) {
  return rate === "hourly"
    ? 3600
    : paidMinutes(t) * 60 * days * (rate === "annual" ? 12 : 1);
}
export function dailyPay(rate: Rate, salary: number, days: number, t: Shift) {
  return Math.floor(
    (salary * paidMinutes(t) * 60) / baseSeconds(rate, days, t),
  );
}
export function modeFor(s: State, k: string): Mode {
  if (!isWorkday(s, k)) return s.leave?.[k] ? "leave" : "off";
  return s.logs[k]?.mode ?? (s.logs[k]?.remote ? "remote" : "office");
}
export function planDay(s: State, k: string, mode: Mode, extra: number): State {
  const active = mode !== "leave" && mode !== "off";
  const next = {
    ...s,
    schedule: { ...s.schedule, [k]: active },
    leave: { ...s.leave, [k]: mode === "leave" },
  };
  if (!active) return next;
  const l = logFor(s, k),
    regular = l.regular ?? l.shift ?? standard,
    t = { ...regular };
  if (!Number.isInteger(extra) || extra < 0 || extra > 720)
    throw Error("추가 근무는 0~720분으로 입력해 주세요.");
  if (mode === "morning" || mode === "afternoon") {
    const half = Math.floor(paidMinutes(t) / 2);
    if (!half) throw Error("반차를 적용하기에는 근무시간이 너무 짧아요.");
    const before = t.pause ? t.pause[0] - t.start : Infinity;
    const cut = t.start + half;
    if (mode === "afternoon") {
      t.end = cut + (t.pause && half > before ? t.pause[1] - t.pause[0] : 0);
      if (half <= before) t.pause = null;
    } else {
      t.start = cut + (t.pause && half >= before ? t.pause[1] - t.pause[0] : 0);
      if (half >= before) t.pause = null;
    }
  }
  if (extra && mode !== "office" && mode !== "remote")
    throw Error("추가 근무는 사무실 또는 재택만 지원해요.");
  t.end += extra;
  if (t.end - t.start >= 1440)
    throw Error("추가 근무를 포함해 24시간 미만으로 입력해 주세요.");
  const remote = mode === "remote",
    costs = l.costs.slice(),
    transport = l.remote ? l.transport : l.costs[0];
  if (remote !== l.remote) costs[0] = remote ? 0 : transport;
  return {
    ...next,
    logs: {
      ...s.logs,
      [k]: {
        ...l,
        regular,
        shift: t,
        mode,
        extra,
        remote,
        costs,
        transport,
        done: false,
      },
    },
  };
}
export function relativeSeconds(day: string, now: Date): number {
  const today = key(now),
    seconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  return day === today
    ? seconds
    : day > today
      ? 0
      : day === offset(today, -1)
        ? 86400 + seconds
        : 172800;
}
export function currentDay(s: State, now: Date): string {
  const today = key(now),
    prev = offset(today, -1);
  if (!isWorkday(s, prev)) return today;
  const shift = logFor(s, prev).shift ?? standard;
  const time = relativeSeconds(prev, now);
  return shift.end >= 1440 &&
    (time < shift.end * 60 ||
      (time < shift.end * 60 + 3600 &&
        time - 86400 < (logFor(s, today).shift ?? standard).start * 60))
    ? prev
    : today;
}
export function calculate(l: Log, sec: number) {
  const t = l.shift ?? standard,
    regular = l.regular ?? t;
  const start = t.start * 60,
    finish = t.end * 60;
  const [a, b] = (t.pause ?? [t.end, t.end]).map((x) => x * 60);
  const cost = l.costs.reduce((sum, x) => sum + x, 0);
  const divisor = baseSeconds(l.rate ?? "monthly", l.days, regular);
  const elapsed =
    Math.max(0, Math.min(sec, a) - start) +
    Math.max(0, Math.min(sec, finish) - b);
  const gross = Math.floor((l.salary * elapsed) / divisor),
    end = Math.floor((l.salary * paidMinutes(t) * 60) / divisor) - cost;
  const needed = Math.ceil((cost * divisor) / l.salary);
  const recovery =
    cost === 0
      ? "출근비 없음"
      : end < 0
        ? "하루 급여 초과"
        : clock(start + needed + (needed > a - start ? b - a : 0)) +
          (gross >= cost ? " 출근비 회수" : " 회수 예정");
  const status =
    sec < start
      ? "출근 전"
      : sec >= finish
        ? "퇴근"
        : sec >= a && sec < b
          ? "휴게 중"
          : l.extra && l.regular && sec >= l.regular.end * 60
            ? "추가 근무"
            : l.remote
              ? "재택근무 중"
              : "출근 중";
  return { gross, cost, net: gross - cost, end, recovery, status };
}

export const original = ["교통비", "커피", "점심", "기타"];
export function changeBase(
  s: State,
  name: string,
  amount: number | null,
): State {
  const labels = (s.labels ?? original).slice();
  const base = s.base.slice();
  const title = name.trim();
  if (!title || title === "기타" || title.length > 10)
    throw Error("기타 외의 이름을 1~10자로 입력해 주세요.");
  let i = labels.indexOf(title);
  if (amount === null) {
    if (i < 0) throw Error("항목을 찾을 수 없어요.");
    if (i < 3) {
      labels[i] = "";
      base[i] = 0;
    } else {
      labels.splice(i, 1);
      base.splice(i, 1);
    }
  } else {
    if (i >= 0) throw Error("이미 등록된 이름이에요.");
    if (!Number.isInteger(amount) || amount < 0 || amount > 999999)
      throw Error("0~999,999원으로 입력해 주세요.");
    i = original.includes(title) ? original.indexOf(title) : labels.length;
    labels[i] = title;
    base[i] = amount;
  }
  return { ...s, labels, base };
}

export function costTime(log: Log, amount: number): string {
  const divisor = baseSeconds(
    log.rate ?? "monthly",
    log.days,
    log.regular ?? log.shift ?? standard,
  );
  const minutes = Math.ceil((amount * divisor) / (log.salary * 60));
  if (minutes < 60) return minutes + "분";
  return (
    Math.floor(minutes / 60).toLocaleString("en-US") +
    "시간" +
    (minutes % 60 ? " " + (minutes % 60) + "분" : "")
  );
}

export function addExpense(l: Log, name: string, amount: number): Log {
  const title = name.trim() || "기타";
  if (title.length > 10) throw Error("항목 이름은 10자까지 입력해 주세요.");
  if (!Number.isInteger(amount) || amount < 1 || amount > 999999)
    throw Error("1~999,999원으로 입력해 주세요.");
  const labels = (l.labels ?? original).slice(),
    costs = l.costs.slice();
  const index = labels.indexOf(title);
  if (index >= 0) {
    if (costs[index] + amount > 999999)
      throw Error(title + " 합계가 999,999원을 넘어요.");
    costs[index] += amount;
    return { ...l, costs, done: false };
  }
  return {
    ...l,
    labels: [...labels, title],
    costs: [...costs, amount],
    oneTime: [...(l.oneTime ?? []), title],
    done: false,
  };
}
export function editExpense(l: Log, i: number, amount: number): Log {
  const costs = l.costs.slice(),
    labels = (l.labels ?? original).slice();
  if (
    !Number.isInteger(i) ||
    i < 0 ||
    i >= costs.length ||
    !Number.isInteger(amount) ||
    amount < 0 ||
    amount > 999999
  )
    throw Error("항목과 금액을 확인해 주세요.");
  const name = labels[i];
  if (i >= 4 && amount === 0 && l.oneTime?.includes(name)) {
    costs.splice(i, 1);
    labels.splice(i, 1);
    return {
      ...l,
      labels,
      costs,
      oneTime: l.oneTime.filter((x) => x !== name),
      done: false,
    };
  }
  costs[i] = amount;
  return { ...l, costs, done: false };
}
