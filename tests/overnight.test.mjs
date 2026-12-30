import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  planDay,
  calculate,
  paidMinutes,
  logFor,
  clock,
  currentDay,
  relativeSeconds,
} from "../src/domain/model.ts";
import { overnight } from "../src/domain/overnight.ts";
const k = "2026-12-31";
const shift = overnight({ start: 1260, end: 300, pause: [30, 90] });
const s = { ...initial, shift, rate: "hourly", salary: 10000 };
const log = planDay(s, k, "office", 120).logs[k];
test("자정 이후 휴게와 퇴근", () => {
  assert.deepEqual(shift, { start: 1260, end: 1740, pause: [1470, 1530] });
  assert.equal(paidMinutes(shift), 420);
  assert.equal(clock(90000), "익일 01:00");
  assert.equal(
    paidMinutes(overnight({ start: 1200, end: 240, pause: [1410, 30] })),
    420,
  );
  assert.throws(() =>
    paidMinutes(overnight({ start: 1200, end: 240, pause: [600, 630] })),
  );
  assert.throws(() =>
    planDay(
      { ...s, shift: { start: 720, end: 1500, pause: null } },
      k,
      "office",
      660,
    ),
  );
});
test("연말 출근일 귀속과 익일 결산", () => {
  const state = planDay(s, k, "office", 120);
  const now = new Date(2027, 0, 1, 6, 59, 59);
  assert.equal(currentDay(state, now), k);
  assert.equal(relativeSeconds(k, now), 1860 * 60 - 1);
  assert.equal(currentDay(state, new Date(2027, 0, 1, 9)), "2027-01-01");
  assert.equal(currentDay(planDay(state, k, "leave", 0), now), "2027-01-01");
});

test("익일 퇴근 및 휴게는 유지하고 기본 단가로 계산", () => {
  const at = (m) => calculate(log, m * 60);
  assert.equal(at(1470).gross, at(1530).gross);
  assert.equal(at(1740).gross, 70000);
  assert.equal(at(1859).status, "추가 근무");
  assert.equal(at(1860).status, "퇴근");
  assert.equal(at(1860).end, 72500);
  assert.equal(
    calculate({ ...log, costs: [40000] }, 1440 * 60).recovery,
    "익일 02:00 회수 예정",
  );
});
test("예전 가산율 무시", () => {
  const old = { ...log, policy: { night: 50, overtime: 50, leave: 100 } };
  assert.equal(
    calculate(logFor({ ...s, logs: { [k]: old } }, k), 172800).gross,
    90000,
  );
});
test("자정을 넘기는 추가 근무", () => {
  const l = planDay(
    { ...initial, rate: "hourly", salary: 10000 },
    k,
    "office",
    420,
  ).logs[k];
  assert.equal(l.shift.end, 1500);
  assert.equal(calculate(l, 90000).gross, 150000);
});
