import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  logFor,
  calculate,
  monthDates,
  offset,
  weekday,
} from "../src/domain/model.ts";
const day = logFor(initial, "2026-12-30");
for (const [hour, status, gross] of [
  [8, "출근 전", 0],
  [9, "출근 중", 0],
  [12, "휴게 중", 56250],
  [12.5, "휴게 중", 56250],
  [13, "출근 중", 56250],
  [14, "출근 중", 75000],
  [18, "퇴근", 150000],
  [23, "퇴근", 150000],
]) {
  test("시각 " + hour, () => {
    const v = calculate(day, hour * 3600);
    assert.equal(v.gross, gross);
    assert.equal(v.net, gross - 17500);
    assert.equal(v.status, status);
  });
}
for (const [cost, result] of [
  [17500, "09:56 출근비 회수"],
  [7500, "09:24 출근비 회수"],
  [3000, "09:09:36 출근비 회수"],
  [56250, "12:00 출근비 회수"],
  [56251, "13:00:01 출근비 회수"],
  [0, "출근비 없음"],
  [150001, "하루 급여 초과"],
])
  test("비용 " + cost, () =>
    assert.equal(calculate({ ...day, costs: [cost] }, 64800).recovery, result),
  );
test("윤년, 연말, 주말", () => {
  assert.equal(monthDates("2028-02").length, 29);
  assert.equal(offset("2026-12-31", 1), "2027-01-01");
  assert.equal(weekday("2027-01-02"), false);
});
test("기록 기준 고정", () =>
  assert.equal(
    logFor({ ...initial, salary: 4000000, logs: { saved: day } }, "saved")
      .salary,
    3000000,
  ));
