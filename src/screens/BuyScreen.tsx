import { useState } from "react";
import { View, TextInput, Pressable } from "react-native";
import type { Workday } from "../application/useWorkday";
import { themes } from "../ui/shared";
import { groupAmount, parseAmount } from "../domain/amount";
import { buy, labor, minutesText } from "../domain/insights";
import { original, dateLabel, calculate } from "../domain/model";
export function BuyScreen({ vm }: { vm: Workday }) {
  const { s, day, log, on, cash, v, navigate } = vm;
  const { css, txt, button, ink, muted, green, mint, tint } =
    themes[s.theme ?? "mint"];
  const [price, setPrice] = useState("");
  const [name, setName] = useState("");
  const [replace, setReplace] = useState(false);
  const [err, setErr] = useState("");
  const amount = Number(price);
  const labels = log.labels ?? original;
  const i = labels.indexOf(name.trim() || "기타");
  const collision = i >= 0 && log.costs[i] > 0;
  const change = replace && collision;
  const delta = amount - (change ? log.costs[i] : 0);
  const recent = [
    ...new Set(
      Object.keys(s.logs)
        .sort()
        .reverse()
        .flatMap((k) => s.logs[k].costs.filter((x) => x > 0)),
    ),
  ].slice(0, 3);
  function choose(x: string) {
    setName(x);
    setReplace(false);
    setErr("");
  }
  function record() {
    try {
      vm.purchase(buy(log, name, amount, change));
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  const input = {
    backgroundColor: tint,
    color: ink,
    fontFamily: "P700",
    padding: 14,
    borderRadius: 14,
    fontSize: 17,
  };
  return (
    <View style={[css.panel, { gap: 12 }]}>
      {txt("살까 말까", 26, 800)}
      {txt(dateLabel(day) + " · 내 급여로 계산하는 가격", 14, 500, muted)}
      <TextInput
        autoFocus
        keyboardType="number-pad"
        accessibilityLabel="구매 가격"
        placeholder="가격을 입력하세요 (원)"
        placeholderTextColor={muted}
        value={groupAmount(price)}
        onChangeText={(t) => {
          setPrice(parseAmount(t, price));
          setErr("");
        }}
        style={[input, { fontSize: 24 }]}
      />
      <View style={[css.inline, { flexWrap: "wrap" }]}>
        {(recent.length ? recent : [4500, 6000, 10000]).map((x) =>
          button(cash(x), () => {
            setPrice(String(x));
            setErr("");
          }),
        )}
      </View>
      <View style={[css.tinted, { backgroundColor: mint, gap: 6 }]}>
        {txt(
          amount ? cash(amount) + "을 벌려면" : "이 가격은 내 시간으로",
          15,
          700,
          green,
        )}
        {txt(
          amount ? minutesText(labor(log, amount)) : "몇 분일까요?",
          32,
          800,
        )}
        {txt(
          amount
            ? "이만큼 일해야 해요. 아직 기록하지 않았어요."
            : "가격을 누르거나 직접 입력해 보세요.",
          14,
          500,
          muted,
        )}
      </View>
      {on && amount > 0 && (
        <>
          <TextInput
            accessibilityLabel="구매 항목"
            placeholder="이름 (비워두면 기타)"
            placeholderTextColor={muted}
            maxLength={10}
            value={name}
            onChangeText={choose}
            style={input}
          />
          <View style={[css.inline, { flexWrap: "wrap" }]}>
            {[...new Set(["간식", ...labels.filter((x) => x && x !== "기타")])]
              .slice(0, 5)
              .map((n) => button(n, () => choose(n), n === name))}
          </View>
          {collision && (
            <>
              {txt(
                (name.trim() || "기타") +
                  " " +
                  cash(log.costs[i]) +
                  "이 이미 있어요.",
                15,
                700,
              )}
              <View style={css.inline}>
                {button("한 번 더 추가", () => setReplace(false), !change)}
                {button("기존 금액 수정", () => setReplace(true), change)}
              </View>
            </>
          )}
          {txt("구매하면 어떻게 달라질까요?", 18, 800)}
          {[
            [
              "출근비에 쓴 시간",
              minutesText(labor(log, v.cost)),
              minutesText(labor(log, v.cost + delta)),
            ],
            ["현재 남는 돈", cash(v.net), cash(v.net - delta)],
            ["퇴근 후 예상", cash(v.end), cash(v.end - delta)],
          ].map(([k, a, b]) => (
            <View key={k} style={[css.row, css.line]}>
              {txt(k, 14, 500, muted)}
              {txt(a + " → " + b, 15, 700, green)}
            </View>
          ))}
          {log.done &&
            txt("기록하면 이 날짜는 다시 결산해야 해요.", 14, 500, muted)}
          {!!err && txt(err, 15, 700, "#a33320")}
          {button("샀어요 · " + cash(amount) + " 기록", record, true)}
        </>
      )}
      {!on && txt("쉬는 날에는 가격 계산만 할 수 있어요.", 15, 500, muted)}
      {button("계산만 하고 돌아가기", () => navigate(0))}
    </View>
  );
}
