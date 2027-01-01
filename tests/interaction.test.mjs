import test from "node:test";
import assert from "node:assert/strict";
import { createExitGuard, createWriteGate } from "../src/domain/interaction.ts";

test("첫 뒤로가기는 안내, 2초 이내 두 번째는 종료 후 대기 초기화", () => {
  const g = createExitGuard();
  assert.equal(g.press(0), false);
  assert.equal(g.press(1999), true);
  assert.equal(g.press(2000), false);
});
test("2초 경계와 만료, 시계가 뒤로 바뀌면 다시 안내", () => {
  const g = createExitGuard();
  for (const time of [1000,3000,9000,8000]) assert.equal(g.press(time), false);
  assert.equal(g.press(8100), true);
});
test("화면 조작이나 백그라운드 진입 시 종료 대기 취소", () => {
  const g = createExitGuard();
  g.press(100);
  g.cancel();
  assert.equal(g.press(101), false);
});
test("빠른 연속 저장과 처리 중 재진입은 한 번만 반영", () => {
  const gate = createWriteGate(), version = gate.version();
  let count = 0;
  const run = () => gate.run(version, () => {
    count++;
    assert.equal(gate.run(version, () => count++), false);
  });
  assert.equal(run(), true);
  assert.equal(run(), false);
  assert.equal(count, 1);
  assert.equal(gate.run(gate.version(), () => count++), true);
  assert.equal(count, 2);
  assert.equal(run(), false);
});
test("쓰기 실패는 같은 입력으로 즉시 재시도 가능", () => {
  const gate = createWriteGate(), v = gate.version();
  assert.throws(() => gate.run(v, () => {throw Error("full");}), /full/);
  assert.equal(gate.run(v, () => {}), true);
  assert.equal(gate.version(), v+1);
});
