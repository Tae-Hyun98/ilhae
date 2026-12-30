import test from "node:test";
import assert from "node:assert/strict";
import { changeBase, initial, logFor, calculate } from "../src/domain/model.ts";
test("추가 및 삭제가 과거 기록에 영향을 주지 않음", () => {
  const added = changeBase(initial, "주차비", 3000);
  const old = logFor(added, "old");
  assert.equal(calculate(old, 50400).cost, 20500);
  const next = changeBase({ ...added, logs: { old } }, "주차비", null);
  assert.equal(logFor(next, "old").labels[4], "주차비");
  assert.equal(calculate(logFor(next, "new"), 50400).cost, 17500);
});
test("전체 삭제 후 교통비 복원", () => {
  let s = initial;
  for (const n of ["커피", "점심", "교통비"]) s = changeBase(s, n, null);
  assert.equal(calculate(logFor(s, "a"), 50400).cost, 0);
  assert.equal(logFor(changeBase(s, "교통비", 3200), "a").transport, 3200);
});
test("이름 중복·빈칸·예약어와 잘못된 금액 방지", () => {
  for (const n of [" 커피 ", " ", "기타"])
    assert.throws(() => changeBase(initial, n, 50));
  for (const x of [-1, 0.5, 1000000])
    assert.throws(() => changeBase(initial, "주차비", x));
});
