import { View, Pressable } from "react-native";
import { Settings, ChevronDown } from "lucide-react-native";
import { themes } from "../ui/shared";
import { dateLabel, clock, modeFor, modes, paidMinutes } from "../domain/model";
import { labor, minutesText } from "../domain/insights";
import type { Workday } from "../application/useWorkday";
export function IncomeHeader({ vm }: { vm: Workday }) {
  const { s, day, log, on, v, cash, sec, shift, preview } = vm;
  const { css, txt, green, muted, mint, tint } = themes[s.theme ?? "mint"];
  const before = sec < shift.start * 60;
  const minutes = labor(log, v.cost);
  const worked = labor(log, v.gross);
  const total = paidMinutes(shift);
  const base = before ? total : worked;
  const remaining = minutes - base;
  return (
    <View
      style={{
        paddingHorizontal: 20,
        paddingTop: 6,
        paddingBottom: 24,
        gap: 2,
        backgroundColor: "white",
      }}
    >
      <View style={css.row}>
        {txt("일해서뭐남지", 22, 800, "#000000")}
        <Pressable
          style={[css.iconButton, { marginRight: -10 }]}
          accessibilityRole="button"
          accessibilityLabel="설정"
          onPress={() => vm.navigate(3)}
        >
          <Settings color="#000000" size={23} />
        </Pressable>
      </View>
      <View style={css.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityHint="달력에서 날짜 선택"
          onPress={() => vm.dates("pick")}
          style={[css.inline, { minHeight: 48 }]}
        >
          {txt(dateLabel(day), 15, 700)}
          <ChevronDown size={16} color={muted} />
        </Pressable>
        <View
          style={{
            backgroundColor: tint,
            borderRadius: 14,
            paddingHorizontal: 10,
            paddingVertical: 4,
          }}
        >
          {txt(on ? v.status : modes[modeFor(s, day)], 13, 700, green)}
        </View>
      </View>
      {on ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={dateLabel(day) + " " + (preview !== null ? "미리보기 " : "") +
            "출근비 " + minutesText(minutes) + ", " + (before ? "퇴근 후 예상 " : "출근비 뺀 수입 ") +
            cash(before ? v.end : v.net) + ", 계산 기준 보기"}
          onPress={() => vm.panel("info")}
          style={{
            backgroundColor: mint,
            padding: 18,
            borderRadius: 22,
            gap: 6,
          }}
        >
          {txt(
            preview !== null
              ? clock(sec) + " 미리보기 · 출근비 환산"
              : before
                ? "출근비를 벌려면"
                : "출근비를 버는 데 필요한 시간",
            15,
            700,
            green,
          )}
          {txt(minutesText(minutes), 34, 800)}
          <View
            style={{
              height: 12,
              borderRadius: 8,
              overflow: "hidden",
              flexDirection: "row",
              backgroundColor: "white",
              marginVertical: 5,
            }}
          >
            <View
              style={{
                width: (Math.min(1, minutes / Math.max(base, 1)) * 100 +
                  "%") as `${number}%`,
                backgroundColor: green,
              }}
            />
          </View>
          {txt(
            before
              ? "하루 근무 " +
                  minutesText(total) +
                  " 중 " +
                  minutesText(minutes) +
                  "이 출근비예요."
              : remaining > 0
                ? v.end < 0
                  ? "출근비가 하루 급여보다 많아요."
                  : "출근비 회수까지 근무 " + minutesText(remaining)
                : "일한 " +
                  minutesText(worked) +
                  " 중 " +
                  minutesText(Math.max(0, Math.ceil(base - 1e-9) - Math.ceil(minutes - 1e-9))) +
                  "이 남았어요.",
            15,
            500,
          )}
          <View style={[css.row, { marginTop: 6, flexWrap: "wrap", gap: 6 }]}>
            {txt(
              before
                ? "퇴근 후 예상"
                : preview !== null
                  ? "예상 잔액"
                  : "출근비 뺀 수입",
              15,
              700,
            )}
            {txt(cash(before ? v.end : v.net), 22, 800, green)}
          </View>
          {!before &&
            sec < shift.end * 60 &&
            txt(
              "퇴근까지 더 쓰지 않으면 " + cash(v.end) + "이 남아요.",
              14,
              500,
              muted,
            )}
          <View style={[css.row, { gap: 6, flexWrap: "wrap" }]}>
            {txt(v.recovery, 13, 700, green)}
            {txt("계산 기준 ›", 13, 700, green)}
          </View>
        </Pressable>
      ) : (
        <View style={css.tinted}>
          {txt("쉬는 날이에요", 24, 800)}
          {txt("살까 말까에서 가격을 근무시간으로 바꿔보세요.", 15)}
        </View>
      )}
    </View>
  );
}
