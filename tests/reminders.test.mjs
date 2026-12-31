import test from "node:test";
import assert from "node:assert/strict";
import { initial, planDay, offset } from "../src/domain/model.ts";
import {
  validMinutes,
  planReminders,
  changes,
  clicked,
  disabled,
} from "../src/domain/reminders.ts";
const s = { ...initial, onboarding: false };
const prefs = { start: true, end: true };
const d = "2026-12-31";
const now = new Date(2026, 11, 31, 8);
const items = (state, p = prefs, t = now) =>
  planReminders(state, p, t).filter((x) => x.day === d);
const hours = (state) => items(state).map((x) => new Date(x.at).getHours());
test("기본 비활성화 및 첫 실행 예약 방지", () => {
  assert.deepEqual(planReminders(s, disabled, now), []);
  assert.deepEqual(planReminders(initial, prefs, now), []);
});
test("출퇴근 독립 선택 및 지난 시각 제외", () => {
  assert.deepEqual(hours(s), [9, 18]);
  assert.deepEqual(
    items(s, { start: false, end: true }).map((x) => x.kind),
    ["end"],
  );
  assert.deepEqual(
    items(s, { start: true, end: false }).map((x) => x.kind),
    ["start"],
  );
  assert.deepEqual(
    items(s, prefs, new Date(2026, 11, 31, 9)).map((x) => x.kind),
    ["end"],
  );
  assert.equal(items(s, prefs, new Date(2026, 11, 31, 18)).length, 0);
});
test("휴무·연차·결산한 날 제외", () => {
  for (const mode of ["off", "leave"])
    assert.deepEqual(items(planDay(s, d, mode, 0)), []);
  const a = planDay(s, d, "office", 0);
  a.logs[d].done = true;
  assert.deepEqual(items(a), []);
});
test("반차·재택·추가 근무 반영", () => {
  assert.deepEqual(hours(planDay(s, d, "morning", 0)), [14, 18]);
  assert.deepEqual(hours(planDay(s, d, "afternoon", 0)), [9, 14]);
  assert.deepEqual(hours(planDay(s, d, "remote", 60)), [9, 19]);
});
test("연말 야간 근무, 익일 휴무에도 전날 결산 연결", () => {
  const a = planDay(
    { ...s, shift: { start: 1260, end: 1740, pause: null } },
    d,
    "office",
    60,
  );
  const b = planDay(a, "2027-01-01", "off", 0);
  const list = items(b, prefs, new Date(2027, 0, 1, 2));
  assert.equal(list.length, 1);
  assert.equal(list[0].at, new Date(2027, 0, 1, 6).getTime());
  assert.deepEqual(clicked(list[0].id), { day: d, kind: "end" });
  assert.equal(clicked("other"), null);
});
test("28일 범위와 주말 출근, 예약 중복 없음", () => {
  const all = {
    ...s,
    schedule: Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [offset(d, i), true]),
    ),
  };
  const list = planReminders(all, prefs, now);
  assert.equal(list.length, 56);
  assert.equal(list.at(-1).day, offset(d, 27));
  assert.equal(new Set(list.map((x) => x.id)).size, 56);
  const regular = planReminders(s, prefs, now);
  assert.equal(regular.length, 38); // 20 weekdays minus New Year's Day
  assert.equal(regular.some(x => x.day === "2027-01-01"), false);
  assert.equal(list.filter(x => x.day === "2027-01-01").length, 2);
});
test("일정 수정은 퇴근만 교체, 제3의 알림은 유지", () => {
  const ids = items(s).map((x) => x.id);
  ids.push("other");
  assert.deepEqual(changes(ids, items(s)), { remove: [], add: [] });
  const updated = items(planDay(s, d, "office", 30));
  assert.deepEqual(changes(ids, updated), {
    remove: [ids[1]],
    add: [updated[1]],
  });
  assert.deepEqual(changes(ids, []).remove, ids.slice(0, 2));
});

test("출근 전과 퇴근 후 시각을 각각 적용하고 지난 예약은 제외", () => {
  const p = { ...prefs, before: 30, after: 10 };
  const [a,b] = items(s,p);
  assert.equal(a.at, +new Date(2026,11,31,8,30));
  assert.equal(b.at, +new Date(2026,11,31,18,10));
  assert.deepEqual(items(s,p,new Date(a.at)), [b]);
  assert.deepEqual(changes([a.id,b.id],items(s,{...p,after:30})).remove,[b.id]);
});
test("전날 밤 출근 알림도 다음 날 근무로 연결", () => {
  const state = {...s,shift:{start:10,end:490,pause:null}};
  const [a] = items(state,{...prefs,before:30},new Date(2026,11,30,23));
  assert.equal(a.at,+new Date(2026,11,30,23,40));
  assert.deepEqual(clicked(a.id),{day:d,kind:"start"});
});
test("야간 결산이 두 번째 자정을 지나도 출근일 유지", () => {
  const state = {...s,shift:{start:1435,end:2860,pause:null}};
  const [b] = items(state,{...prefs,after:30},new Date(2027,0,2));
  assert.equal(b.at,+new Date(2027,0,2,0,10));
  assert.deepEqual(clicked(b.id),{day:d,kind:"end"});
});
test("이전 버전 및 잘못된 알림 간격은 정시로 복구", () => {
  assert.deepEqual([undefined,null,"30",-10,5,0,10,30].map(validMinutes),[0,0,0,0,0,0,10,30]);
});
