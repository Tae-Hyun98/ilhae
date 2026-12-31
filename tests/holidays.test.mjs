import test from "node:test";
import assert from "node:assert/strict";
import { holiday } from "../src/domain/holidays.ts";
import { initial, isWorkday, defaultWorkday, modeFor, logFor, monthDates } from "../src/domain/model.ts";
import { month, week } from "../src/domain/insights.ts";
import { budgetSummary, withBudget } from "../src/domain/budget.ts";

test("한국 2027 월력요항 24일과 대체휴일", () => {
  const days = Array.from({ length: 12 }, (_, i) =>
    monthDates("2027-" + String(i+1).padStart(2,"0"))).flat();
  assert.equal(days.filter(holiday).length, 24);
  for (const d of ["02-09","05-03","07-19","08-16","10-04","10-11","12-27"])
    assert.match(holiday("2027-" + d), /대체공휴일/);
  assert.equal(holiday("2027-06-07"), undefined);
  assert.equal(holiday("2027-09-15"), "추석");
  assert.equal(holiday("2026-07-17"), "제헌절");
  assert.equal(holiday("2025-07-17"), undefined);
  assert.equal(holiday("2026-06-03"), "지방선거");
  assert.equal(holiday("2026-09-28"), undefined);
  assert.match(holiday("2028-10-05"), /대체공휴일/);
});

test("공휴일 직접 선택, 평일만 기본값, 기존 결산 유지와 휴무 재선택", () => {
  const d = "2027-01-01";
  assert.equal(defaultWorkday(d), false);
  assert.equal(modeFor(initial, d), "off");
  assert.equal(isWorkday(initial, d, { [d]: true }), true);
  const s = { ...initial, logs: { [d]: { ...logFor(initial,d), done:true } } };
  assert.equal(week(s,d).count, 1);
  assert.equal(month(s,d).count, 1);
  assert.equal(month({ ...s, schedule:{ [d]:false } },d).count, 0);
  assert.equal(s.logs[d].done, true);
});
test("공휴일에 출근을 선택한 경우에만 월 예산 일수 증가", () => {
  const d = "2027-02-09";
  const s = withBudget(initial,"2027-02",200000);
  const count = state => budgetSummary(state, month(state,d), "2027-02-01").days;
  assert.equal(count(s),18);
  assert.equal(count({...s, schedule:{[d]:true}}),19);
});
