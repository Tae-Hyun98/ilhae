import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  initial,
  offset,
  logFor,
  changeBase,
  planDay,
  addExpense,
  calculate,
} from "../src/domain/model.ts";
import { week, recentAmounts } from "../src/domain/insights.ts";
import { openStore } from "../src/data/sqliteStore.ts";

const day = "2026-12-31",
  next = "2027-01-01";
function fixture() {
  let s = changeBase(
    {
      ...initial,
      theme: "plum",
      rate: "hourly",
      salary: 18000,
      onboarding: false,
      shift: { start: 1260, end: 1740, pause: [1470, 1530] },
    },
    "통행료",
    3100,
  );
  s = planDay(s, day, "remote", 120);
  s.logs[day] = { ...addExpense(s.logs[day], "간식", 6000), done: true };
  s = planDay(s, next, "leave", 0);
  return changeBase(s, "통행료", null);
}
function setup(t, source) {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  if (source !== undefined) {
    sql.exec("CREATE TABLE data(id INTEGER PRIMARY KEY,body TEXT NOT NULL)");
    sql.prepare("INSERT INTO data VALUES(1,?)").run(source);
  }
  const db = {
    execSync: (q) => sql.exec(q),
    runSync: (q, ...args) => sql.prepare(q).run(...args),
    getAllSync: (q) => sql.prepare(q).all(),
  };
  return { sql, db, one: (q) => sql.prepare(q).get() };
}
test("신규 DB의 여섯 테이블과 설정", (t) => {
  const { db, one } = setup(t);
  const s = openStore(db).load();
  assert.equal(s.salary, initial.salary);
  assert.equal(
    one("SELECT count(*) n FROM sqlite_master WHERE type='table'").n,
    6,
  );
  assert.equal(one("PRAGMA user_version").user_version, 2);
});
test("야간 재택·일회성·삭제된 기본비·연말 리포트와 원본 보존", (t) => {
  const s = fixture(),
    raw = JSON.stringify(s),
    { db, one } = setup(t, raw);
  const restored = openStore(db).load();
  assert.deepEqual(week(restored, day), week(s, day));
  assert.deepEqual(restored.logs[day], s.logs[day]);
  assert.equal(restored.leave[next], true);
  assert.equal(restored.theme, "plum");
  assert.equal(one("SELECT name FROM expenses WHERE one_time=1").name, "간식");
  assert.equal(one("SELECT body FROM data").body, raw);
  assert.deepEqual(openStore(db).load(), restored);
});
test("항목명·급여유형·근무시간이 없던 예전 기록", (t) => {
  const l = logFor(initial, day);
  for (const k of ["shift", "labels", "rate"]) delete l[k];
  const { db } = setup(
    t,
    JSON.stringify({ ...initial, logs: { [day]: l }, hidden: true }),
  );
  assert.deepEqual(
    calculate(openStore(db).load().logs[day], 50400),
    calculate(l, 50400),
  );
});
test("손상된 JSON과 유효하지 않은 배열은 원본 그대로 유지", (t) => {
  for (const raw of ["{", "null", JSON.stringify({ ...initial, base: [0] })]) {
    const { db, one } = setup(t, raw);
    assert.throws(() => openStore(db));
    assert.equal(one("PRAGMA user_version").user_version, 0);
    assert.equal(one("SELECT body FROM data").body, raw);
  }
});
test("이전 중 오류 후 스키마 롤백 및 재시도", (t) => {
  const raw = JSON.stringify(fixture()),
    { db, one } = setup(t, raw);
  const run = db.runSync;
  db.runSync = (q, ...v) => {
    if (q.includes("INTO expenses")) throw Error("중단");
    run(q, ...v);
  };
  assert.throws(() => openStore(db), /중단/);
  assert.equal(one("PRAGMA user_version").user_version, 0);
  assert.equal(
    one("SELECT count(*) n FROM sqlite_master WHERE type='table'").n,
    1,
  );
  assert.equal(one("SELECT body FROM data").body, raw);
  db.runSync = run;
  assert.equal(openStore(db).load().logs[day].done, true);
});
test("저장 결과 대조 실패 시 이전 취소", (t) => {
  const { db, one } = setup(t, JSON.stringify(fixture())),
    run = db.runSync;
  db.runSync = (q, ...v) => {
    if (q.includes("INTO expenses")) v[3]++;
    run(q, ...v);
  };
  assert.throws(() => openStore(db));
  assert.equal(one("PRAGMA user_version").user_version, 0);
});
test("설정만 변경하면 결산 행은 그대로 유지하고 재실행해도 재이전하지 않음", (t) => {
  const { db, sql } = setup(t, JSON.stringify(fixture())),
    store = openStore(db);
  sql.exec(
    "CREATE TRIGGER protect BEFORE DELETE ON expenses BEGIN SELECT RAISE(ABORT,'unexpected'); END",
  );
  store.save({ ...store.load(), theme: "blue" });
  assert.equal(openStore(db).load().theme, "blue");
});
test("수정 실패 시 메모리와 DB 원복, 다시 저장하면 과거 비용 행 중복 없음", (t) => {
  const { db, sql, one } = setup(t, JSON.stringify(fixture())),
    store = openStore(db),
    old = store.load();
  const updated = planDay(old, day, "office", 0);
  sql.exec(
    "CREATE TRIGGER fail BEFORE INSERT ON expenses BEGIN SELECT RAISE(ABORT,'fail'); END",
  );
  assert.throws(() => store.save(updated));
  assert.equal(store.load(), old);
  assert.deepEqual(openStore(db).load(), old);
  sql.exec("DROP TRIGGER fail");
  store.save(updated);
  assert.equal(
    one("SELECT count(*) n FROM expenses").n,
    updated.logs[day].costs.length,
  );
  assert.deepEqual(openStore(db).load().logs[day], updated.logs[day]);
});
test("전체 초기화 시 구버전 사본과 하위 지출 삭제", (t) => {
  const { db, one } = setup(t, JSON.stringify(fixture()));
  openStore(db).save(initial);
  assert.equal(one("SELECT count(*) n FROM expenses").n, 0);
  assert.equal(
    one("SELECT name FROM sqlite_master WHERE name='data'"),
    undefined,
  );
  assert.deepEqual(openStore(db).load().logs, {});
});
test("지원하지 않는 미래 DB는 수정하지 않음", (t) => {
  const { db, sql, one } = setup(t);
  sql.exec("PRAGMA user_version=3");
  assert.throws(() => openStore(db));
  assert.equal(one("PRAGMA user_version").user_version, 3);
});
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("파일 DB를 닫고 다시 열어도 변경한 일별 기록과 사용자 설정이 유지된다", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "workleft-test-"));
  const file = join(dir, "workleft.db");
  let sql = new DatabaseSync(file);
  t.after(() => {
    sql.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const db = {
    execSync: (q) => sql.exec(q),
    runSync: (q, ...args) => sql.prepare(q).run(...args),
    getAllSync: (q) => sql.prepare(q).all(),
  };
  const legacy = fixture();
  for (let n = 1; n <= 365; n++) {
    const k = offset(day, -n);
    legacy.logs[k] = { ...logFor(legacy, k), done: true };
  }
  sql.exec("CREATE TABLE data(id INTEGER PRIMARY KEY, body TEXT NOT NULL)");
  sql.prepare("INSERT INTO data VALUES(1,?)").run(JSON.stringify(legacy));
  const store = openStore(db),
    s = store.load();
  const edited = addExpense(s.logs[day], "주차비", 2500);
  store.save({ ...s, theme: "blue", logs: { ...s.logs, [day]: edited } });
  sql.close();
  sql = new DatabaseSync(file);
  const result = openStore(db).load();
  assert.equal(result.theme, "blue");
  assert.equal(Object.keys(result.logs).length, 366);
  assert.deepEqual(result.logs[day], edited);
  assert.equal(
    sql.prepare("PRAGMA integrity_check").get().integrity_check,
    "ok",
  );
  assert.deepEqual(sql.prepare("PRAGMA foreign_key_check").all(), []);
});
test("복원은 기존 일자를 교체하고 재조회 불일치면 전체 롤백", (t) => {
  const { db, sql } = setup(t, JSON.stringify(fixture()));
  const store = openStore(db),
    before = store.load();
  const next = planDay(
    { ...initial, theme: "blue" },
    "2027-02-04",
    "office",
    0,
  );
  sql.exec(
    "CREATE TRIGGER mismatch AFTER INSERT ON expenses BEGIN UPDATE expenses SET amount=amount+1 WHERE day=NEW.day AND slot=NEW.slot; END",
  );
  assert.throws(() => store.save(next, true));
  assert.deepEqual(openStore(db).load(), before);
  assert.equal(store.load(), before);
  sql.exec("DROP TRIGGER mismatch");
  store.save(next, true);
  const restored = openStore(db).load();
  assert.equal(restored.theme, "blue");
  assert.deepEqual(Object.keys(restored.logs), ["2027-02-04"]);
});

test("v1 예산 테이블 이전 실패 시 롤백 후 재시도 및 초기화", (t) => {
  const { db, sql, one } = setup(t);
  openStore(db).save(fixture());
  const before = openStore(db).load();
  sql.exec("DROP TABLE monthly_budgets; PRAGMA user_version=1");
  assert.throws(() => openStore({ ...db, execSync(q) {
    if (q.includes("user_version=2")) throw Error("중단");
    db.execSync(q);
  } }), /중단/);
  assert.equal(one("PRAGMA user_version").user_version, 1);
  const store = openStore(db);
  assert.deepEqual(store.load(), before);
  const budgets = { "2026-12": 300000, "2027-01": 200000 };
  store.save({ ...before, budgets }, true);
  assert.deepEqual(openStore(db).load().budgets, budgets);
  store.save({ ...before, budgets: { "2027-01": 250000 } }, true);
  assert.deepEqual(openStore(db).load().budgets, { "2027-01": 250000 });
  store.save(before, true);
  assert.equal(openStore(db).load().budgets, undefined);
  store.save({ ...before, budgets });
  store.save(initial);
  assert.equal(one("SELECT count(*) n FROM monthly_budgets").n, 0);
});

test("recent amounts preserve newest day and item order, skipping duplicates", () => {
  assert.deepEqual(recentAmounts({}), []);
  assert.deepEqual(recentAmounts({
    [day]: { costs: [0, 100, 200, 300] },
    [next]: { costs: [400, 0, 100, 400] },
  }), [400, 100, 200]);
});

test("incremental saves reject invalid changes and persist deletions", t => {
  const { db } = setup(t);
  const store = openStore(db);
  const s = fixture();
  store.save(s);
  store.save({...s, theme:"blue"});
  const current = store.load();
  for (const patch of [
    {schedule: {...s.schedule, [day]: 1}},
    {leave: {"2026-02-30": true}},
    {logs: {...s.logs, [day]: {...s.logs[day], done: 1}}},
    {logs: {...s.logs, "2026-02-30": s.logs[day]}},
  ]) {
    assert.throws(() => store.save({...current, ...patch}));
    assert.equal(store.load(), current);
  }
  assert.deepEqual(openStore(db).load().logs[day], s.logs[day]);
  store.save({...current, logs:{}});
  assert.deepEqual(openStore(db).load().logs, {});
});
