import test from "node:test";
import assert from "node:assert/strict";
import { month, monthStart, week, minutesText } from "../src/domain/insights.ts";
import { initial, logFor, calculate } from "../src/domain/model.ts";

const day = "2028-02-29";
const s = { ...initial, rate: "hourly", salary: 18000, base: [3000, 4500, 10500, 0] };
const log = { ...logFor(s, day), done: true };

test("말일에서 이동해도 2월을 건너뛰지 않고 연말을 넘긴다", () => {
  assert.equal(monthStart("2028-01-31", 1), "2028-02-01");
  assert.equal(monthStart("2028-03-31", -1), "2028-02-01");
  assert.equal(monthStart("2027-12-31", 1), "2028-01-01");
  assert.equal(monthStart("2028-01-01", -1), "2027-12-01");
  assert.equal(month(s, day).dates.length, 29);
  assert.equal(month(s, "2027-02-12").dates.length, 28);
});

test("월 경계, 주말 출근, 연차, 휴무, 미결산과 급여 변경을 반영", () => {
  const state = {
    ...s,
    schedule: { "2028-02-26": true, "2028-02-24": false, "2028-02-23": false },
    leave: { "2028-02-23": true },
    logs: {
      "2028-01-31": log,
      "2028-02-23": log,
      "2028-02-24": log,
      "2028-02-25": { ...log, done: false },
      "2028-02-26": { ...log, salary: 36000 },
      "2028-02-27": log,
      [day]: log,
      "2028-03-01": log,
    },
  };
  const r = month(state, day);
  assert.deepEqual(r.days.map(x => x.date), ["2028-02-26", day]);
  assert.equal(r.count, 2);
  assert.equal(r.cost, 36000);
  assert.equal(r.time, 90);
  assert.equal(r.average, 18000);
  assert.equal(r.net, 396000);
  assert.equal(r.worked, 960);
  assert.equal(r.items[0].name, "점심");
  assert.equal(r.items[0].cost, 21000);
  assert.equal(r.items.reduce((sum, item) => sum + item.cost, 0), r.cost);
  assert.equal(week(state, day).cost, 36000);
});

test("야간 근무는 퇴근한 달이 아닌 출근일에 집계", () => {
  const overnight = { ...log, shift: { start: 1260, end: 1740, pause: null } };
  const state = { ...s, logs: { [day]: overnight } };
  assert.equal(month(state, day).net, calculate(overnight, 0).end);
  assert.equal(month(state, "2028-03-01").count, 0);
});

test("지출 없는 결산은 일평균에 포함하고 빈 달은 비교에서 제외", () => {
  const zero = { ...log, costs: [0, 0, 0, 0] };
  assert.equal(month(s, day).average, null);
  const r = month({ ...s, logs: { [day]: zero } }, day);
  assert.equal(r.average, 0);
  assert.equal(r.items.length, 0);
  assert.equal(r.count, 1);
  assert.equal(month({ ...s, logs: { [day]: zero, "2028-02-28": log } }, day).average, 9000);
});

test("항목 순서가 바뀌어도 이름별로 모으고 환산 시간은 합산 후 올림", () => {
  const logs = {
    [day]: { ...log, labels: ["간식", "음료"], costs: [10, 2] },
    "2028-02-28": { ...log, labels: ["음료", "간식"], costs: [3, 10] },
  };
  const r = month({ ...s, logs }, day);
  assert.deepEqual(r.items.map(x => x.cost), [20, 5]);
  assert.equal(minutesText(r.time), "1분");
});
