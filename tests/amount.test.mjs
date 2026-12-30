import test from "node:test";
import assert from "node:assert/strict";
import { groupAmount, parseAmount } from "../src/domain/amount.ts";
test("금액 표기", () => {
  for (const [x, y] of [
    ["", ""],
    ["0", "0"],
    ["999", "999"],
    ["1000", "1,000"],
    ["-17500", "-17,500"],
    ["999999999", "999,999,999"],
  ])
    assert.equal(groupAmount(x), y);
});
test("원화 입력과 수정", () => {
  for (const [x, y] of [
    ["", ""],
    ["000", "0"],
    ["3,000,000", "3000000"],
    ["1,0000", "10000"],
    ["-1", "50"],
    ["1.5", "50"],
    ["1000000000", "50"],
  ])
    assert.equal(parseAmount(x, "50"), y);
});
