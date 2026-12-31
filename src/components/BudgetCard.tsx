import { useState } from "react";
import { TextInput, View } from "react-native";
import type { Workday } from "../application/useWorkday";
import type { month } from "../domain/insights";
import { budgetSummary, validBudget } from "../domain/budget";
import { groupAmount, parseAmount } from "../domain/amount";
import { themes } from "../ui/shared";

type Props = { vm: Workday; report: ReturnType<typeof month> };

export function BudgetCard({ vm, report }: Props) {
  const { css, txt, button, green, muted, ink, mint } = themes[vm.s.theme ?? "mint"];
  const { s, today, cash } = vm;
  const period = report.start.slice(0, 7);
  const b = budgetSummary(s, report, today);
  const [mode, setMode] = useState<"view" | "edit" | "remove">("view");
  const [draft, setDraft] = useState("");
  const [error, warn] = useState("");
  const accent = b && b.remaining < 0 ? "#A63828" : green;

  function save(value: number | null) {
    if (value !== null && !validBudget(value)) {
      warn("1원부터 999,999,999원까지 입력해 주세요.");
      return;
    }
    if (!vm.saveBudget(period, value)) {
      warn("저장하지 못했어요. 다시 시도해 주세요.");
      return;
    }
    setMode("view");
    warn("");
  }
  const cancel = () => { setMode("view"); warn(""); };
  return (
    <View style={[css.tinted, { gap: 8 }]}>
      <View style={[css.row, { gap: 8, flexWrap: "wrap" }]}>
        {txt("월 출근비 예산", 17, 800)}
        {mode === "view" && button(b ? "수정" : "예산 설정", () => {
          setDraft(b ? String(b.limit) : "");
          setMode("edit");
        })}
      </View>
      {mode === "edit" ? (
        <>
          {txt("선택한 달에만 적용해요.", 14, 500, muted)}
          <View style={[css.inline, { backgroundColor: "white", borderRadius: 12, paddingHorizontal: 12 }]}>
            <TextInput
              accessibilityLabel="월 출근비 예산 금액"
              keyboardType="number-pad"
              value={groupAmount(draft)}
              placeholder="예산 입력"
              placeholderTextColor={muted}
              style={{ minHeight: 50, flex: 1, color: ink, fontFamily: "P700", fontSize: 20 }}
              onChangeText={(text) => {
                const next = parseAmount(text, draft);
                warn(next === draft && text.replaceAll(",", "") !== draft
                  ? "숫자를 최대 9자리까지 입력해 주세요." : "");
                setDraft(next);
              }}
            />
            {txt("원", 16, 700)}
          </View>
          {button("예산 저장", () => save(Number(draft)), true)}
          <View style={[css.row, { flexWrap: "wrap" }]}>
            {button("취소", cancel)}
            {b && button("예산 삭제", () => { warn(""); setMode("remove"); })}
          </View>
        </>
      ) : mode === "remove" ? (
        <>
          {txt("이 달의 예산을 삭제할까요? 결산 기록은 그대로 남아요.", 15)}
          <View style={css.row}>
            {button("취소", cancel)}
            {button("삭제 확인", () => save(null))}
          </View>
        </>
      ) : !b ? (
        txt("예산을 정하면 남은 근무일에 하루 얼마씩 쓸 수 있는지 보여드려요.", 14, 500, muted)
      ) : (
        <>
          {txt(cash(Math.abs(b.remaining)) + (b.remaining < 0 ? " 초과" : " 남음"), 23, 800, accent)}
          <View style={{ backgroundColor: mint, height: 8, borderRadius: 4 }}>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: accent,
              width: `${Math.min(100, b.percent)}%` }} />
          </View>
          {txt("예산 " + cash(b.limit) + " 중 " + cash(report.cost) + " 사용", 14, 500, muted)}
          {b.daily !== null && b.remaining > 0 &&
            txt("남은 근무 " + b.days + "일 · 하루 " + cash(b.daily), 15, 700, green)}
          {b.pending > 0 && txt("지난 근무일 중 미결산 " + b.pending + "일의 비용은 빠져 있어요.", 14, 500, muted)}
        </>
      )}
      {!!error && txt(error, 14, 700, "#A63828")}
    </View>
  );
}
