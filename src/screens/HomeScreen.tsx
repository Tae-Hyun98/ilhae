import { modeFor, modes } from "../domain/model";
import { View } from "react-native";
import { offset, dateLabel } from "../domain/model";
import { themes } from "../ui/shared";
import { type Workday } from "../application/useWorkday";
import { ExpenseList } from "../components/ExpenseList";
import { IncomeHeader } from "../components/IncomeHeader";
import { TimeRuler } from "../components/TimeRuler";
export function HomeScreen({ vm }: { vm: Workday }) {
  const { txt, button, row, tint, mint, green } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const { s, day, on, log, canClose, panel, jump, dates } = vm;
  return (
    <>
      {<IncomeHeader vm={vm} />}
      <View
        style={{
          backgroundColor: "white",
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          marginTop: -14,
          paddingHorizontal: 20,
          flexGrow: 1,
        }}
      >
        {row(
          "근무 형태",
          modes[modeFor(s, day)] +
            (on && log.extra ? " · 추가 " + log.extra + "분" : ""),
          () => vm.plan(true),
        )}
        {on && vm.hi >= 1440 && (
          <View style={{ paddingVertical: 8 }}>
            {txt("익일 퇴근 · 출근일 기준으로 결산해요", 14, 700, green)}
          </View>
        )}
        {on ? (
          <>
            {<TimeRuler vm={vm} />}
            {<ExpenseList vm={vm} />}
            <View
              style={{
                marginTop: "auto",
                paddingVertical: canClose ? 16 : 8,
                gap: 10,
              }}
            >
              {canClose
                ? button(
                    log.done ? "결산 보기" : "오늘 결산하기",
                    () => panel("close"),
                    true,
                  )
                : null}
            </View>
          </>
        ) : (
          <View style={{ paddingVertical: 24, gap: 10 }}>
            {txt("다가오는 일정", 20, 800)}
            {Array.from({ length: 5 }, (_, i) => offset(day, i + 1)).map((d) =>
              row(dateLabel(d), modes[modeFor(s, d)], () => jump(d)),
            )}
            {button("출근 날짜 설정", () => dates("edit"), true)}
          </View>
        )}
      </View>
    </>
  );
}
