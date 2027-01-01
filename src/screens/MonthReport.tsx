import { ReportAdSlot } from "../components/ReportAdSlot";
import { BudgetCard } from "../components/BudgetCard";
import { useMemo } from "react";
import { View } from "react-native";
import type { Workday } from "../application/useWorkday";
import { month, monthStart, minutesText } from "../domain/insights";
import { dateLabel, local } from "../domain/model";
import { themes } from "../ui/shared";

type Props = { vm: Workday; anchor: string; set: (date: string) => void };

export function MonthReport({ vm, anchor, set }: Props) {
  const { s, cash, today, jump } = vm;
  const { css, green, muted, mint, txt, button, row } = themes[s.theme ?? "mint"];
  const r = useMemo(() => month(s, anchor), [s, anchor]);
  const prev = useMemo(() => month(s, monthStart(anchor, -1)), [s, anchor]);
  const delta = r.average !== null && prev.average !== null
    ? r.average - prev.average : null;
  const title = anchor.slice(0, 4) + "년 " + (local(anchor).getMonth() + 1) + "월";
  return (
    <>
      <View style={css.row}>
        {button("이전", () => set(monthStart(anchor, -1)))}
        {txt(title, 17, 800)}
        {button("다음", () => set(monthStart(anchor, 1)))}
      </View>
      {r.start !== monthStart(today) && button("이번 달로 돌아가기", () => set(today))}
      {!r.count && <BudgetCard key={r.start} vm={vm} report={r} />}
      {!r.count ? (
        <View style={[css.tinted, { gap: 8 }]}>
          {txt("이달에 완료한 결산이 없어요", 19, 800)}
          {txt("근무일에 하루 결산을 저장하면 출근비와 그만큼 벌기 위해 일한 시간을 볼 수 있어요.", 15, 500, muted)}
          {button("오늘 보기", vm.goToday)}
        </View>
      ) : (
        <>
          <View style={[css.tinted, { backgroundColor: mint, padding: 18, gap: 6 }]}>
            {txt("결산 " + r.count + "일  ·  총 출근비", 14, 700, green)}
            {txt(cash(r.cost), 30, 800)}
            {txt("출근비를 벌기 위해 일한 시간", 15, 500)}
            {txt(minutesText(r.time), 24, 800, green)}
            <View style={[css.row, { flexWrap: "wrap", marginTop: 8 }]}>
              {txt("하루 평균 출근비", 14, 500)}
              {txt(cash(r.average ?? 0), 16, 700)}
            </View>
            {delta !== null && txt(delta === 0 ? "지난달과 하루 평균이 같아요."
              : "지난달보다 하루 " + cash(Math.abs(delta)) + (delta > 0 ? " 더 썼어요." : " 덜 썼어요."), 14, 700, green)}
          </View>
          <View style={[css.row, { flexWrap: "wrap", gap: 6 }]}>
            {txt("총 근무시간", 15, 500, muted)}
            {txt(minutesText(r.worked), 16, 700)}
          </View>
          <View style={[css.row, { flexWrap: "wrap", gap: 6 }]}>
            {txt("출근비를 뺀 예상 수입", 15, 500, muted)}
            {txt(cash(r.net), 16, 800)}
          </View>
          <BudgetCard key={r.start} vm={vm} report={r} />
          <View style={{ marginTop: 12 }}>{txt("항목별 지출", 20, 800)}</View>
          {!r.cost && txt("결산한 날에 지출한 출근비가 없어요.", 15, 500, muted)}
          {r.items.map((item) => {
            const share = item.cost / r.cost * 100;
            return (
              <View key={item.name} style={{ gap: 6, marginBottom: 6 }}>
                <View style={[css.row, { gap: 8, flexWrap: "wrap" }]}>
                  {txt(item.name, 16, 700)}
                  {txt(cash(item.cost), 16, 700)}
                </View>
                <View style={{ backgroundColor: mint, height: 8, borderRadius: 4 }}>
                  <View style={{ backgroundColor: green, width: (share + "%") as `${number}%`, height: 8, borderRadius: 4 }} />
                </View>
                <View style={css.row}>
                  {txt(share < 1 ? "1% 미만" : Math.round(share) + "%", 14, 500, muted)}
                  {txt(minutesText(item.time), 14, 700, green)}
                </View>
              </View>
            );
          })}
          {txt("날짜별 출근비", 20, 800)}
          {txt("결산한 출근일 기준이에요. 날짜를 누르면 해당 기록으로 이동해요.", 14, 500, muted)}
          {r.days.map(({ date, cost }) => row(dateLabel(date), cash(cost), () => jump(date)))}
          <ReportAdSlot test={vm.testAds} unitId={vm.reportAds.unitId} adFree={vm.adFree} width={vm.w} />
        </>
      )}
    </>
  );
}
