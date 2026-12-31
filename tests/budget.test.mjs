import test from "node:test";
import assert from "node:assert/strict";
import { initial, logFor } from "../src/domain/model.ts";
import { month } from "../src/domain/insights.ts";
import { budgetSummary, withBudget } from "../src/domain/budget.ts";
import { exportFile, parseBackup } from "../src/data/transfer.ts";

const today = "2026-12-28";
const base = { ...initial, base: [3000, 4500, 10500, 0], onboarding: false };
const log = { ...logFor(base, today), done: true };
const state = {
  ...base, logs: { [today]: log, "2026-12-30": { ...log, done: false } },
  schedule: { "2026-12-29": false }, leave: { "2026-12-29": true },
};
const summary = (s, now = today) => budgetSummary(s, month(s, today), now);
test("결산만 차감하고 휴무와 연차를 제외해 일 예산을 내림", () => {
  const s = withBudget(state, "2026-12", 50001);
  const b = summary(s);
  assert.equal(b.remaining, 32001);
  assert.equal(b.days, 2);
  assert.equal(b.daily, 16000);
  assert.equal(summary(s, "2027-01-01").daily, null);
  assert.equal(summary(state), null);
  assert.equal(summary({ ...s, logs: {} }).days, 3);
});
test("정확히 소진, 초과 및 월별 수정과 삭제", () => {
  const s = withBudget(withBudget(state, "2026-12", 18000), "2027-01", 100);
  assert.equal(summary(s).remaining, 0);
  const over = summary(withBudget(s, "2026-12", 10000));
  assert.equal(over.remaining, -8000);
  assert.equal(over.daily, 0);
  assert.equal(over.percent, 180);
  assert.deepEqual(withBudget(s, "2026-12", null).budgets, { "2027-01": 100 });
  assert.equal(s.budgets["2026-12"], 18000);
});
test("기존 백업 호환과 예산 복원 및 잘못된 월·금액 차단", () => {
  const doc = JSON.parse(exportFile(state, "backup").body);
  assert.equal(parseBackup(JSON.stringify(doc)).state.budgets, undefined);
  const s = withBudget(state, "2026-12", 999999999);
  assert.deepEqual(parseBackup(exportFile(s, "backup").body).state.budgets, s.budgets);
  for (const budgets of [null, [], { "2026-13": 10 }, { "2026-12": 0 }, { "2026-12": 1.2 }, { "2026-12": 1000000000 }]) {
    assert.throws(() => parseBackup(JSON.stringify({ ...doc, state: { ...state, budgets } })));
  }
});
