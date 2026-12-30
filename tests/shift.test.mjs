import test from "node:test";
import assert from "node:assert/strict";
import {
  minutes,
  paidMinutes,
  logFor,
  initial,
  calculate,
  standard,
} from "../src/domain/model.ts";
const shift = { start: 510, end: 1020, pause: [710, 740] };
const entry = logFor({ ...initial, shift }, "2026-12-30");
test("시간 파싱", () => {
  assert.equal(minutes("0830"), 510);
  assert.equal(minutes("8:30"), 510);
  for (const x of ["8:3", "25:01", "18:60", "-105", ""])
    assert.throws(() => minutes(x));
});
test("근무와 휴게 유효성", () => {
  for (const s of [
    { start: 1050 },
    { pause: [720, 710] },
    { pause: [500, 600] },
    { pause: [900, 1050] },
  ])
    assert.throws(() => paidMinutes({ ...shift, ...s }));
  assert.equal(paidMinutes(shift), 480);
});
test("사용자 근무 시각 경계", () => {
  for (const [m, status] of [
    [509, "출근 전"],
    [510, "출근 중"],
    [710, "휴게 중"],
    [740, "출근 중"],
    [1020, "퇴근"],
  ])
    assert.equal(calculate(entry, m * 60).status, status);
  assert.equal(calculate(entry, 710 * 60).gross, 62500);
  assert.equal(calculate(entry, 740 * 60).gross, 62500);
  assert.equal(calculate(entry, 1020 * 60).end, 132500);
});
test("휴게 직전과 직후의 회수 시각", () => {
  assert.equal(
    calculate({ ...entry, costs: [62500] }, 65000).recovery,
    "11:50 출근비 회수",
  );
  assert.equal(
    calculate({ ...entry, costs: [62501] }, 65000).recovery,
    "12:20:01 출근비 회수",
  );
});
test("무휴게 근무", () => {
  let d = { ...entry, shift: { start: 600, end: 960, pause: null } };
  assert.equal(calculate(d, 780 * 60).gross, 75000);
  assert.equal(calculate(d, 780 * 60).recovery, "10:42 출근비 회수");
});
test("기존 및 새 기록 호환", () => {
  let old = { ...entry };
  delete old.shift;
  const s = { ...initial, logs: { old, entry }, shift: standard };
  assert.equal(calculate(logFor(s, "old"), 510 * 60).status, "출근 전");
  assert.equal(calculate(logFor(s, "entry"), 510 * 60).status, "출근 중");
  assert.equal(calculate(logFor(s, "new"), 510 * 60).status, "출근 전");
});
