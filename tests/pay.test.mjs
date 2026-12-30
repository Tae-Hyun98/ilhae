import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  calculate,
  planDay,
  logFor,
  modeFor,
  standard,
  paidMinutes,
  dailyPay,
} from "../src/domain/model.ts";
const day = "2026-12-30";
for (const [rate, salary] of [
  ["monthly", 3000000],
  ["annual", 36000000],
  ["hourly", 18750],
]) {
  const state = { ...initial, rate, salary };
  const log = (mode, extra = 0) => planDay(state, day, mode, extra).logs[day];
  test(rate + " 하루 및 회수", () => {
    assert.equal(dailyPay(rate, salary, 20, standard), 150000);
    const v = calculate(log("office"), 14 * 3600);
    assert.equal(v.net, 57500);
    assert.equal(v.recovery, "09:56 출근비 회수");
  });
  test(rate + " 반차 절반 및 휴게", () => {
    const morning = log("morning"),
      afternoon = log("afternoon");
    assert.equal(morning.shift.start, 840);
    assert.equal(afternoon.shift.end, 840);
    for (const l of [morning, afternoon]) {
      assert.equal(paidMinutes(l.shift), 240);
      assert.equal(calculate(l, 86400).gross, 75000);
    }
  });
  test(rate + " 추가 1시간 및 복귀", () => {
    const extended = log("office", 60);
    assert.equal(calculate(extended, 66600).status, "추가 근무");
    assert.equal(calculate(extended, 68400).gross, 168750);
    const reset = planDay(
      { ...state, logs: { [day]: extended } },
      day,
      "office",
      0,
    );
    assert.deepEqual(reset.logs[day].shift, standard);
  });
}
test("재택 교통비 복원과 근무 제외 기록 보존", () => {
  let s = planDay(initial, day, "remote", 0);
  assert.equal(s.logs[day].costs[0], 0);
  for (const m of ["off", "leave"]) {
    s = planDay(s, day, m, 0);
    assert.equal(modeFor(s, day), m);
    assert.equal(s.schedule[day], false);
  }
  assert.equal(planDay(s, day, "office", 0).logs[day].costs[0], 3000);
});
test("추가 근무 유효성", () => {
  for (const x of [-1, 721, 0.5])
    assert.throws(() => planDay(initial, day, "office", x));
});
test("예전 기록은 월급 유지", () => {
  const old = { ...logFor(initial, day) };
  delete old.rate;
  const s = { ...initial, logs: { [day]: old }, rate: "hourly", salary: 10000 };
  assert.equal(calculate(logFor(s, day), 86400).gross, 150000);
  assert.equal(calculate(logFor(s, "2026-12-31"), 86400).gross, 80000);
});
