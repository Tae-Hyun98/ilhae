import test from "node:test";
import assert from "node:assert/strict";
import {
  addExpense,
  editExpense,
  costTime,
  calculate,
  initial,
  logFor,
  planDay,
  changeBase,
} from "../src/domain/model.ts";
const day = "2026-12-30",
  l = { ...logFor(initial, day), done: true };
test("출근비를 충당하는 근무 분은 올림", () => {
  assert.equal(costTime(l, 17500), "56분");
  assert.equal(costTime(l, 4500), "15분");
  assert.equal(costTime(l, 18751), "1시간 1분");
  assert.equal(costTime(l, 0), "0분");
  assert.equal(costTime({ ...l, rate: "hourly", salary: 10000 }, 5000), "30분");
  assert.equal(
    costTime(planDay(initial, day, "morning", 0).logs[day], 17500),
    "56분",
  );
});
test("이름 생략 시 기타 누적, 결산 해제", () => {
  const a = addExpense(addExpense(l, "", 1000), "  ", 2000);
  assert.equal(a.done, false);
  assert.equal(a.costs[3], 3000);
  assert.equal(l.costs[3], 0);
  assert.equal(calculate(a, 50400).net, 54500);
});
test("날짜별로 이름 붙인 비용을 추가하고 0원으로 삭제", () => {
  const a = addExpense(addExpense(l, "주차비", 2000), " 주차비 ", 3000);
  assert.equal(a.costs[4], 5000);
  assert.equal(a.labels[4], "주차비");
  assert.equal(
    logFor({ ...initial, logs: { [day]: a } }, "2026-12-31").costs.length,
    4,
  );
  assert.deepEqual(editExpense(a, 4, 0).costs, l.costs);
  assert.equal(a.costs.length, 5);
});
test("같은 이름의 고정비에 합산하고 0원이어도 고정 항목 유지", () => {
  const a = logFor(changeBase(initial, "통행료", 2000), day);
  const b = addExpense(a, "통행료", 1500);
  assert.equal(b.costs[4], 3500);
  assert.equal(editExpense(b, 4, 0).labels[4], "통행료");
  assert.equal(a.costs[4], 2000);
});
test("구버전과 금액 상한 검사", () => {
  const old = { ...l, labels: undefined };
  assert.equal(addExpense(old, "주차비", 3000).labels[3], "기타");
  for (const x of [-1, 0, 0.5, 1000000])
    assert.throws(() => addExpense(l, "", x));
  assert.throws(() => addExpense(l, "커피", 999999));
});
