import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { MonthReport } from "./MonthReport";
import { ReportAdSlot } from "../components/ReportAdSlot";
import { useState, useMemo } from "react";
import { View, Pressable } from "react-native";
import type { Workday } from "../application/useWorkday";
import { themes } from "../ui/shared";
import { week, minutesText } from "../domain/insights";
import { offset, dateLabel, calculate, modeFor, modes } from "../domain/model";
export function WeekScreen({ vm }: { vm: Workday }) {
  const { s, cash, day, today, jump, work } = vm;
  const { css, txt, button, row, muted, mint, green } =
    themes[s.theme ?? "mint"];
  const [monthly, select] = useState(false);
  const [anchor, set] = useState(day);
  const r = useMemo(() => week(s, anchor), [s, anchor]);
  const prev = useMemo(() => week(s, offset(anchor, -7)), [s, anchor]);
  const top = r.items[0];
  const diff = r.time - prev.time;
  return (
    <View style={[css.panel, { gap: 10 }]}>
      <View style={[css.row, { flexWrap: "wrap", gap: 6 }]}>
        {txt(monthly ? "월간 리포트" : "주간 리포트", vm.w < 360 ? 21 : 25, 800)}
        <View style={[css.inline, { backgroundColor: mint, borderRadius: 14, gap: 0 }]}>
          {["주간", "월간"].map((label, i) => {
            const active = monthly === (i === 1);
            return (
              <Pressable
                key={label}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => select(i === 1)}
                style={[css.chip, { minWidth: 54, backgroundColor: active ? green : mint }]}
              >
                {txt(label, 14, 700, active ? "white" : green)}
              </Pressable>
            );
          })}
        </View>
      </View>
      {monthly ? (
        <MonthReport vm={vm} anchor={anchor} set={set} />
      ) : (
        <>
      <View style={css.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="이전 주"
          onPress={() => set(offset(anchor, -7))}
          style={({ pressed }) => [css.iconButton, { borderRadius: 16, backgroundColor: mint, opacity: pressed ? 0.6 : 1 }]}
        >
          <ChevronLeft size={24} color={green} />
        </Pressable>
        {txt(
          r.start.slice(5).replace("-", "/") +
            " – " +
            r.dates[6].slice(5).replace("-", "/"),
          16,
          700,
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="다음 주"
          onPress={() => set(offset(anchor, 7))}
          style={({ pressed }) => [css.iconButton, { borderRadius: 16, backgroundColor: mint, opacity: pressed ? 0.6 : 1 }]}
        >
          <ChevronRight size={24} color={green} />
        </Pressable>
      </View>
      <View
        style={[css.tinted, { backgroundColor: mint, gap: 6, padding: 20 }]}
      >
        {txt("결산 " + r.count + "일 · 출근비 " + cash(r.cost), 15, 700, green)}
        {r.count > 0 && txt("출근비를 벌기 위해 일한 시간", 14, 500)}
        {txt(r.count ? minutesText(r.time) : "첫 결산을 기다려요", 28, 800)}
        {txt(
          r.count
            ? minutesText(r.worked) + " 일하고 " + cash(r.net) + "이 남았어요."
            : "퇴근 후 오늘 화면에서 결산하면 비용과 시간이 여기에 모여요.",
          15,
          500,
        )}
        {r.time > 0 && (
          <View
            style={{
              flexDirection: "row",
              height: 12,
              overflow: "hidden",
              borderRadius: 6,
            }}
          >
            {r.items.map((x, i) => (
              <View
                key={x.name}
                style={{
                  flex: x.time,
                  backgroundColor: [
                    green,
                    "#e7a544",
                    "#9683cc",
                    "#599bc1",
                    "#bc7769",
                  ][i % 5],
                }}
              />
            ))}
          </View>
        )}
        {r.count > 0 &&
          r.count === prev.count &&
          txt(
            diff
              ? "지난주 같은 일수보다 " +
                  minutesText(Math.abs(diff)) +
                  (diff > 0 ? " 더 들었어요." : " 덜 들었어요.")
              : "지난주와 같은 시간이에요.",
            14,
            700,
            green,
          )}
      </View>
      {r.items.map((x, i) => (
        <View key={x.name} style={[css.row, css.line, { flexWrap: "wrap" }]}>
          <View style={[css.inline, { flexGrow: 1, flexShrink: 1, minWidth: 84 }]}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: [
                  green,
                  "#e7a544",
                  "#9683cc",
                  "#599bc1",
                  "#bc7769",
                ][i % 5],
              }}
            />
            {txt(x.name, 15, 700)}
          </View>
          <View style={{ alignItems: "flex-end", gap: 3 }}>
            {txt(cash(x.cost), 15, 700)}
            {txt(minutesText(x.time), 14, 700, green)}
          </View>
        </View>
      ))}
      {top && (
        <View style={[css.tinted, { gap: 5 }]}>
          {txt("다음 주에 하나만 바꾼다면?", 16, 800)}
          {txt(
            top.name +
              " 비용을 10% 줄이면 약 " +
              cash(Math.round(top.cost / 10)) +
              ", 근무 " +
              minutesText(top.time / 10) +
              "에 해당해요.",
            15,
          )}
        </View>
      )}
      <View style={css.row}>
        {txt("날짜별 기록", 20, 800)}
        {button("이번 주", () => set(today))}
      </View>
      {r.dates.map((k) =>
        row(
          dateLabel(k),
          !work(k)
            ? modes[modeFor(s, k)]
            : s.logs[k]?.done
              ? cash(calculate(s.logs[k], 0).end)
              : k > today
                ? "예정"
                : "미결산",
          () => jump(k),
        ),
      )}
      {button("날짜별 상세 보기", () => vm.navigate(4))}
      {r.count > 0 && <ReportAdSlot test={vm.testAds} unitId={vm.reportAds.unitId} adFree={vm.adFree} width={vm.w} />}
        </>
      )}
    </View>
  );
}
