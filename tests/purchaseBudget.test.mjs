import test from "node:test";
import assert from "node:assert/strict";
import { purchaseBaseline } from "../src/domain/budget.ts";
import { initial, logFor, calculate } from "../src/domain/model.ts";
import { buy, month } from "../src/domain/insights.ts";

const day = "2026-12-31";
const base = {
  ...initial, onboarding: false, base: [3000, 4500, 10000, 0],
  budgets: { "2026-12": 40000, "2027-01": 90000 },
};
const done = { ...logFor(base, day), done: true };
const state = {
  ...base,
  logs: {
    "2026-12-29": { ...done, done: false },
    "2026-12-30": done,
    "2027-01-01": done,
  },
};

test("선택일 기본 비용을 포함하고 다른 미결산일과 다른 달은 제외", () => {
  assert.equal(purchaseBaseline(state, day).before, 5000);
  assert.equal(purchaseBaseline(state, "2027-01-01").before, 72500);
  assert.equal(month(state, day).cost, 17500);
});

test("결산 여부와 무관하게 선택일은 한 번만 차감하고 저장 전 원본 유지", () => {
  for (const status of [true, false]) {
    const s = { ...state, logs: { ...state.logs, [day]: { ...done, done: status } } };
    const before = structuredClone(s);
    const baseline = purchaseBaseline(s, day);
    assert.equal(baseline.before, 5000);
    for (const [price, replace, expected] of [
      [5000, false, 0], [6500, false, -1500], [2000, true, 7500], [5000, true, 4500],
    ]) {
      const next = buy(logFor(s, day), "커피", price, replace);
      const delta = calculate(next, 0).cost - baseline.cost;
      assert.equal(baseline.before - delta, expected);
      const settled = { ...s, logs: { ...s.logs, [day]: { ...next, done: true } } };
      assert.equal(baseline.limit - month(settled, day).cost, expected);
    }
    assert.deepEqual(s, before);
  }
});

test("예산 미설정, 휴무와 연차는 미리보기 제외, 주말 출근은 포함", () => {
  assert.equal(purchaseBaseline(initial, day), null);
  assert.equal(purchaseBaseline(state, "2026-12-26"), null);
  assert.equal(purchaseBaseline({ ...state, leave: { [day]: true } }, day), null);
  assert.equal(purchaseBaseline({ ...state, schedule: { "2026-12-26": true } }, "2026-12-26").before, 5000);
});

test("월말 야간 근무는 출근일 예산을 사용하고 한도 초과 추가는 거절", () => {
  const s = { ...state, logs: { ...state.logs, [day]: { ...done, shift: { start: 1260, end: 1740, pause: null } } } };
  assert.equal(purchaseBaseline(s, day).limit, 40000);
  assert.throws(() => buy(s.logs[day], "커피", 999999, false));
  assert.equal(buy(s.logs[day], "커피", 999999, true).costs[1], 999999);
});
