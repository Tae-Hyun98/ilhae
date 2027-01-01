import {
  initial,
  original,
  paidMinutes,
  rates,
  modes,
  key,
  local,
  type State,
  type Log,
  type Shift,
} from "../domain/model.ts";

import { StorageConflict } from "./storageError.ts";
import { validBudget } from "../domain/budget.ts";

type Value = string | number | null;
export interface Database {
  execSync(sql: string): void;
  runSync(sql: string, ...args: Value[]): unknown;
  getAllSync<T>(sql: string): T[];
}
const budgetSchema = `CREATE TABLE monthly_budgets (
  period TEXT PRIMARY KEY NOT NULL,
  amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 999999999)
);`;
const schema = `
CREATE TABLE user_settings (
 id INTEGER PRIMARY KEY CHECK(id=1), salary INTEGER NOT NULL CHECK(salary>0),
 days INTEGER NOT NULL CHECK(days BETWEEN 1 AND 31),rate TEXT,theme TEXT,shift TEXT,onboarding INTEGER
);
CREATE TABLE expense_categories (
 slot INTEGER PRIMARY KEY, name TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount>=0)
);
CREATE TABLE work_schedules (
 day TEXT PRIMARY KEY NOT NULL, working INTEGER, on_leave INTEGER
);
CREATE TABLE daily_settlements (
 day TEXT PRIMARY KEY NOT NULL, salary INTEGER NOT NULL CHECK(salary>0),
 days INTEGER NOT NULL CHECK(days BETWEEN 1 AND 31),rate TEXT,shift TEXT,regular TEXT,
 mode TEXT,extra INTEGER,remote INTEGER NOT NULL,transport INTEGER NOT NULL,done INTEGER NOT NULL,
 slots INTEGER NOT NULL CHECK(slots>=4)
);
CREATE TABLE expenses (
 day TEXT NOT NULL REFERENCES daily_settlements(day) ON DELETE CASCADE,
 slot INTEGER NOT NULL, name TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount>=0),
 one_time INTEGER NOT NULL, PRIMARY KEY(day,slot)
);
CREATE INDEX settled_days ON daily_settlements(day) WHERE done=1;
`;
function check(value: unknown): asserts value {
  if (!value) throw new Error("저장된 기록의 형식을 확인할 수 없습니다.");
}
function validDay(day: string) {
  check(/^\d{4}-\d{2}-\d{2}$/.test(day) && key(local(day)) === day);
}
function validPay(v: State | Log) {
  check(
    Number.isSafeInteger(v.salary) &&
      v.salary > 0 &&
      Number.isInteger(v.days) &&
      v.days >= 1 &&
      v.days <= 31,
  );
  check(v.rate === undefined || Object.hasOwn(rates, v.rate));
  for (const t of [v.shift, "regular" in v ? v.regular : undefined]) {
    if (t === undefined) continue;
    check(
      t &&
        Number.isInteger(t.start) &&
        Number.isInteger(t.end) &&
        t.start >= 0 &&
        t.end < 2880,
    );
    check(
      t.pause === null ||
        (Array.isArray(t.pause) &&
          t.pause.length === 2 &&
          t.pause.every(Number.isInteger)),
    );
    check(paidMinutes(t) > 0);
  }
}
function validCosts(costs: number[], labels: string[]) {
  check(
    Array.isArray(costs) &&
      Array.isArray(labels) &&
      costs.length >= 4 &&
      costs.length === labels.length,
  );
  check(
    costs.every((x) => Number.isSafeInteger(x) && x >= 0) &&
      labels.every((x) => typeof x === "string"),
  );
}
export function validate(s: State) {
  validateChanges(s);
}

// Only committed immutable snapshots can supply unchanged references.
function validateChanges(s: State, prev?: State) {
  validPay(s);
  if (s.budgets !== undefined) {
    check(s.budgets && typeof s.budgets === "object" && !Array.isArray(s.budgets));
    for (const [period, amount] of Object.entries(s.budgets)) {
      validDay(period + "-01");
      check(validBudget(amount));
    }
  }
  validCosts(s.base, s.labels ?? original);
  check(s.theme === undefined || ["mint", "blue", "plum"].includes(s.theme));
  check(s.onboarding === undefined || typeof s.onboarding === "boolean");
  for (const table of [
    s.schedule === prev?.schedule && prev ? undefined : s.schedule,
    s.leave === prev?.leave ? undefined : s.leave,
  ]) {
    if (table === undefined) continue;
    check(table && typeof table === "object" && !Array.isArray(table));
    for (const k of Object.keys(table)) {
      validDay(k);
      check(typeof table[k] === "boolean");
    }
  }
  check(s.schedule !== undefined);
  check(s.logs && typeof s.logs === "object" && !Array.isArray(s.logs));
  if (s.logs === prev?.logs) return;
  for (const k of Object.keys(s.logs)) {
    const l = s.logs[k];
    if (prev && l && l === prev.logs[k] && Object.hasOwn(prev.logs, k)) continue;
    validDay(k);
    validPay(l);
    validCosts(l.costs, l.labels ?? original);
    check(
      typeof l.done === "boolean" &&
        typeof l.remote === "boolean" &&
        Number.isSafeInteger(l.transport),
    );
    check(l.mode === undefined || Object.hasOwn(modes, l.mode));
    check(l.extra === undefined || Number.isInteger(l.extra));
    check(
      l.oneTime === undefined ||
        (Array.isArray(l.oneTime) &&
          l.oneTime.every((n) => (l.labels ?? original).includes(n))),
    );
  }
}
const bit = (v?: boolean) => (v === undefined ? null : Number(v));
const encode = (t?: Shift) => (t ? JSON.stringify(t) : null);
const decode = (t: string | null): Shift | undefined =>
  t === null ? undefined : JSON.parse(t);
function settings(s: State) {
  return [
    s.salary,
    s.days,
    s.rate ?? null,
    s.theme ?? null,
    encode(s.shift),
    bit(s.onboarding),
  ];
}
function saveChanges(db: Database, s: State, prev?: State) {
  validateChanges(s, prev);
  if (s.budgets !== prev?.budgets) {
    const periods = new Set([...Object.keys(s.budgets ?? {}), ...Object.keys(prev?.budgets ?? {})]);
    for (const period of periods) {
      const amount = s.budgets?.[period];
      if (amount === prev?.budgets?.[period]) continue;
      if (amount === undefined) db.runSync("DELETE FROM monthly_budgets WHERE period=?", period);
      else db.runSync("INSERT OR REPLACE INTO monthly_budgets(period,amount) VALUES(?,?)", period, amount);
    }
  }
  if (!prev || JSON.stringify(settings(s)) !== JSON.stringify(settings(prev))) {
    db.runSync(
      "INSERT OR REPLACE INTO user_settings(id,salary,days,rate,theme,shift,onboarding) VALUES(1,?,?,?,?,?,?)",
      ...settings(s),
    );
  }
  if (!prev || s.base !== prev.base || s.labels !== prev.labels) {
    db.execSync("DELETE FROM expense_categories");
    s.base.forEach((amount, i) =>
      db.runSync(
        "INSERT INTO expense_categories(slot,name,amount) VALUES(?,?,?)",
        i,
        (s.labels ?? original)[i],
        amount,
      ),
    );
  }
  const dates = s.schedule === prev?.schedule && s.leave === prev?.leave ? [] : new Set(
    [s.schedule, s.leave, prev?.schedule, prev?.leave].flatMap((t) =>
      Object.keys(t ?? {}),
    ),
  );
  for (const k of dates) {
    const w = s.schedule[k],
      l = s.leave?.[k];
    if (w === prev?.schedule[k] && l === prev?.leave?.[k]) continue;
    if (w === undefined && l === undefined)
      db.runSync("DELETE FROM work_schedules WHERE day=?", k);
    else
      db.runSync(
        "INSERT OR REPLACE INTO work_schedules(day,working,on_leave) VALUES(?,?,?)",
        k,
        bit(w),
        bit(l),
      );
  }
  if (s.logs === prev?.logs) return;
  for (const k of Object.keys(prev?.logs ?? {}))
    if (!s.logs[k]) db.runSync("DELETE FROM daily_settlements WHERE day=?", k);
  for (const k of Object.keys(s.logs)) {
    const l = s.logs[k];
    if (l === prev?.logs[k]) continue;
    db.runSync(
      "INSERT OR REPLACE INTO daily_settlements(day,salary,days,rate,shift,regular,mode,extra,remote,transport,done,slots) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
      k,
      l.salary,
      l.days,
      l.rate ?? null,
      encode(l.shift),
      encode(l.regular),
      l.mode ?? null,
      l.extra ?? null,
      bit(l.remote),
      l.transport,
      bit(l.done),
      l.costs.length,
    );
    l.costs.forEach((amount, i) => {
      const name = (l.labels ?? original)[i];
      db.runSync(
        "INSERT INTO expenses(day,slot,name,amount,one_time) VALUES(?,?,?,?,?)",
        k,
        i,
        name,
        amount,
        Number(l.oneTime?.includes(name) ?? false),
      );
    });
  }
}
type PayRow = {
  salary: number;
  days: number;
  rate: State["rate"] | null;
  shift: string | null;
};
type Settlement = PayRow & {
  day: string;
  regular: string | null;
  mode: Log["mode"] | null;
  extra: number | null;
  remote: number;
  done: number;
  transport: number;
  slots: number;
};
type Cost = { slot: number; name: string; amount: number };
function validBit(value: number | null, optional = false) {
  check(value === 0 || value === 1 || (optional && value === null));
}
function read(db: Database): State {
  const [r] = db.getAllSync<
    PayRow & { theme: State["theme"] | null; onboarding: number | null }
  >("SELECT * FROM user_settings WHERE id=1");
  check(r);
  validBit(r.onboarding, true);
  const budgetRows = db.getAllSync<{ period: string; amount: number }>(
    "SELECT period,amount FROM monthly_budgets",
  );
  const s: State = {
    ...(budgetRows.length ? { budgets: Object.fromEntries(budgetRows.map(x => [x.period, x.amount])) } : {}),
    salary: r.salary,
    days: r.days,
    shift: decode(r.shift),
    rate: r.rate ?? undefined,
    theme: r.theme ?? undefined,
    onboarding: r.onboarding === null ? undefined : !!r.onboarding,
    base: [],
    labels: [],
    schedule: {},
    leave: {},
    logs: {},
  };
  for (const x of db.getAllSync<Cost>(
    "SELECT * FROM expense_categories ORDER BY slot",
  )) {
    check(x.slot === s.base.length);
    s.base.push(x.amount);
    s.labels!.push(x.name);
  }
  for (const x of db.getAllSync<{
    day: string;
    working: number | null;
    on_leave: number | null;
  }>("SELECT * FROM work_schedules")) {
    validDay(x.day);
    validBit(x.working, true);
    validBit(x.on_leave, true);
    if (x.working !== null) s.schedule[x.day] = !!x.working;
    if (x.on_leave !== null) s.leave![x.day] = !!x.on_leave;
  }
  const rows = db.getAllSync<Settlement>("SELECT * FROM daily_settlements");
  for (const x of rows) {
    validDay(x.day);
    validBit(x.remote);
    validBit(x.done);
    s.logs[x.day] = {
      salary: x.salary,
      days: x.days,
      rate: x.rate ?? undefined,
      shift: decode(x.shift),
      regular: decode(x.regular),
      mode: x.mode ?? undefined,
      extra: x.extra ?? undefined,
      remote: !!x.remote,
      done: !!x.done,
      transport: x.transport,
      labels: [],
      costs: [],
      oneTime: [],
    };
  }
  for (const x of db.getAllSync<Cost & { day: string; one_time: number }>(
    "SELECT * FROM expenses ORDER BY day,slot",
  )) {
    const l = s.logs[x.day];
    check(l && l.costs.length === x.slot);
    l.labels!.push(x.name);
    l.costs.push(x.amount);
    validBit(x.one_time);
    if (x.one_time) l.oneTime!.push(x.name);
  }
  for (const x of rows) check(s.logs[x.day].costs.length === x.slots);
  validate(s);
  return s;
}

// Compare active fields independent of key order and optional legacy defaults.
function snapshot(s: State) {
  const entries = (m: Record<string, boolean | number>) =>
    Object.keys(m)
      .sort()
      .map((k) => [k, m[k]]);
  return JSON.stringify([
    settings(s),
    s.base,
    s.labels ?? original,
    entries(s.budgets ?? {}),
    entries(s.schedule),
    entries(s.leave ?? {}),
    Object.keys(s.logs)
      .sort()
      .map((k) => {
        const l = s.logs[k];
        return [
          k,
          l.salary,
          l.days,
          l.rate,
          l.mode,
          l.shift,
          l.regular,
          l.extra,
          l.done,
          l.transport,
          l.remote,
          l.costs,
          l.labels ?? original,
          l.oneTime ?? [],
        ];
      }),
  ]);
}
function transaction<T>(db: Database, fn: () => T): T {
  db.execSync("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.execSync("COMMIT");
    return result;
  } catch (e) {
    try { db.execSync("ROLLBACK"); } catch { /* SQLite may already have rolled back. */ }
    throw e;
  }
}
export function openStore(db: Database) {
  db.execSync("PRAGMA foreign_keys=ON");
  const dataVersion = () => db.getAllSync<{ data_version: number }>(
    "PRAGMA data_version",
  )[0].data_version;
  let openedVersion = 0;
  let current = transaction(db, () => {
    openedVersion = dataVersion();
    const integrity = db.getAllSync<{ quick_check: string }>("PRAGMA quick_check(1)");
    check(integrity.length === 1 && integrity[0].quick_check === "ok");
    check(db.getAllSync("PRAGMA foreign_key_check").length === 0);
    const version = db.getAllSync<{ user_version: number }>(
      "PRAGMA user_version",
    )[0].user_version;
    if (version === 2) return read(db);
    if (version === 1) {
      db.execSync(budgetSchema);
      const migrated = read(db);
      db.execSync("PRAGMA user_version=2");
      return migrated;
    }
    check(version === 0);
    const exists =
      db.getAllSync(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='data'",
      ).length > 0;
    const old = exists
      ? db.getAllSync<{ body: string }>("SELECT body FROM data WHERE id=1")[0]
      : undefined;
    // An existing legacy table without its expected row is not a fresh install.
    check(!exists || !!old);
    const source: State = old ? JSON.parse(old.body) : initial;
    db.execSync(schema);
    db.execSync(budgetSchema);
    saveChanges(db, source);
    const restored = read(db);
    check(snapshot(source) === snapshot(restored));
    db.execSync("PRAGMA user_version=2");
    return restored;
  });
  return {
    load: () => current,
    save(next: State, verifyRestore = false) {
      transaction(db, () => {
        // Other connections may have committed after this screen loaded.
        if (openedVersion !== dataVersion()) throw new StorageConflict();
        if (verifyRestore) validate(next);
        saveChanges(db, next, current);
        if (verifyRestore || next === initial) check(snapshot(next) === snapshot(read(db)));
        // Only the app's confirmed full reset passes the initial singleton.
        if (next === initial) db.execSync("DROP TABLE IF EXISTS data");
      });
      current = next;
    },
  };
}
