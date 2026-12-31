import { modeFor, modes, rates } from "../domain/model";
import { View } from "react-native";
import { offset, dateLabel, calculate } from "../domain/model";
import { themes } from "../ui/shared";
import { type Workday } from "../application/useWorkday";
import { ExpenseList } from "../components/ExpenseList";
export function HistoryScreen({ vm }: { vm: Workday }) {
  const { css, green, txt, button, row, tint, mint } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const {
    s,
    today,
    day,
    work,
    on,
    log,
    v,
    canClose,
    cash,
    panel,
    jump,
    dates,
  } = vm;
  return (
    <View style={[css.panel, { gap: 8 }]}>
      <View style={css.row}>
        {txt("기록", 26, 800)}
        {button("리포트로", () => vm.navigate(2))}
      </View>
      {button(dateLabel(day) + "  ▾", () => dates("pick"))}
      {on ? (
        <>
          <View style={[css.tinted, { gap: 6, marginVertical: 6 }]}>
            {txt(
              modes[modeFor(s, day)] + " · " + rates[log.rate ?? "monthly"],
              14,
              700,
              green,
            )}
            {txt(log.done ? "결산 완료" : "퇴근 예상", 15, 700, green)}
            {txt(cash(v.end), 30, 800)}
          </View>
          {<ExpenseList vm={vm} />}
          {canClose &&
            button(
              log.done ? "결산 보기" : "결산 저장",
              () => panel("close"),
              true,
            )}
        </>
      ) : (
        txt(modes[modeFor(s, day)] + " · 근무 수입 집계 제외")
      )}
      <View style={{ marginTop: 12 }}>{txt("최근 7일 결산", 20, 800)}</View>
      {Array.from({ length: 7 }, (_, i) => offset(today, -i)).map((k) =>
        row(
          dateLabel(k),
          !work(k)
            ? modes[modeFor(s, k)]
            : s.logs[k]?.done
              ? cash(calculate(s.logs[k], 64800).end)
              : "미결산",
          () => jump(k),
        ),
      )}
    </View>
  );
}
