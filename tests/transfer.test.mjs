import test from "node:test";
import assert from "node:assert/strict";
import { initial, planDay, addExpense } from "../src/domain/model.ts";
import { exportFile, parseBackup } from "../src/data/transfer.ts";
import { week } from "../src/domain/insights.ts";
const d = "2026-12-31",
  k = "2027-01-01";
let s = planDay(
  {
    ...initial,
    theme: "blue",
    onboarding: false,
    rate: "hourly",
    salary: 18000,
    shift: { start: 1260, end: 1740, pause: [1470, 1530] },
  },
  d,
  "remote",
  60,
);
s.logs[d] = { ...addExpense(s.logs[d], '=1,"값"', 2500), done: true };
s = planDay(s, k, "office", 0);
const stamp = new Date("2027-01-02T01:02:03Z");
test("전체 백업 복원 시 야간·급여·일회성 비용·미결산·리포트 보존", () => {
  const file = exportFile(s, "backup", stamp);
  assert.match(file.name, /\.json$/);
  const b = parseBackup("\ufeff" + file.body);
  assert.equal(b.created, stamp.toISOString());
  assert.deepEqual(b.state, s);
  assert.deepEqual(week(b.state, k), week(s, k));
});
test("잘못된 파일·버전·날짜·금액·누락된 항목 거부", () => {
  const doc = JSON.parse(exportFile(s, "backup").body);
  for (const raw of [
    "bad",
    "null",
    "a,b",
    JSON.stringify({ ...doc, version: 2 }),
    JSON.stringify({ ...doc, format: "other" }),
    JSON.stringify({ ...doc, created: "bad" }),
  ])
    assert.throws(() => parseBackup(raw));
  for (const patch of [
    { salary: -1 },
    { days: 32 },
    { schedule: { "2027-02-29": true } },
    { base: [100] },
    { logs: { [k]: { ...s.logs[k], costs: [-1, 0, 0, 0] } } },
    { theme: "red" },
  ])
    assert.throws(() =>
      parseBackup(JSON.stringify({ ...doc, state: { ...s, ...patch } })),
    );
});
test("결산 CSV는 완료된 근무일과 익일 시각, 원화 정수 및 BOM 보존", () => {
  const { body } = exportFile(s, "daily");
  assert.equal(body.charCodeAt(0), 0xfeff);
  assert.match(body, /익일 06:00/);
  assert.match(body, /,480,144000,17000,127000/);
  assert.ok(!body.includes(k));
  assert.equal(body.trim().split("\r\n").length, 2);
});
test("지출 CSV에 미결산 포함, 쉼표·따옴표 이스케이프 및 수식 방지", () => {
  const { body } = exportFile(s, "costs");
  assert.ok(body.includes('"미결산"'));
  assert.ok(body.includes("'=1," + '""값""'));
  assert.ok(!body.includes('"=1,'));
  assert.ok(!exportFile(planDay(s, k, "off", 0), "costs").body.includes(k));
});
test("비어 있는 내역은 내보내지 않고 설정만 백업 가능", () => {
  for (const kind of ["daily", "costs"])
    assert.throws(() => exportFile(initial, kind));
  assert.deepEqual(
    parseBackup(exportFile(initial, "backup").body).state,
    initial,
  );
});
