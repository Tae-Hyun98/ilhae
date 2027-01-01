import { useEffect, useState } from "react";
import { ReportEnd } from "../components/ReportAdSlot";
import { Toast } from "../components/Toast";
import { BackupScreen } from "../screens/BackupScreen";
import { DayPlanScreen } from "../screens/DayPlanScreen";
import { SetupScreen } from "../screens/SetupScreen";
import { View, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BuyScreen } from "../screens/BuyScreen";
import { WeekScreen } from "../screens/WeekScreen";
import { ChartColumn, House, Calculator } from "lucide-react-native";
import { type State } from "../domain/model";
import { themes } from "../ui/shared";
import { useWorkday } from "../application/useWorkday";
import { EditSheet } from "../components/EditSheet";
import { HomeScreen } from "../screens/HomeScreen";
import { CalendarScreen } from "../screens/CalendarScreen";
import { HistoryScreen } from "../screens/HistoryScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
export function Main({ start }: { start: State }) {
  const vm = useWorkday(start);
  const tabs = !vm.planning && !vm.setup && !vm.s.onboarding && vm.tab !== 5;
  return (
    <View style={{ flex: 1 }} onTouchStart={vm.notice?.kind === "exit" ? vm.clear : undefined}>
      <Content vm={vm} />
      {vm.notice && !vm.modal && <Toast notice={vm.notice} tabs={tabs} />}
    </View>
  );
}

function Content({ vm }: { vm: ReturnType<typeof useWorkday> }) {
  const { css, green, muted, mint, txt, tint } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const { tab, calendar, modal, error, w, day, navigate } = vm;
  const [reached, mark] = useState(false);
  useEffect(() => { if (tab !== 2 || calendar) mark(false); }, [tab, calendar]);
  if (vm.planning) return <DayPlanScreen key={day} vm={vm} />;
  if ((vm.s.onboarding && tab !== 5) || vm.setup)
    return <SetupScreen vm={vm} />;
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: mint, alignItems: "center" }}
    >
      <View style={{ flex: 1, width: w, backgroundColor: "white" }}>
        <ReportEnd.Provider value={reached}>
        <ScrollView
          scrollEventThrottle={100}
          onScroll={tab === 2 && !reached ? ({ nativeEvent: e }) => {
            if (e.contentOffset.y + e.layoutMeasurement.height >= e.contentSize.height - 100) mark(true);
          } : undefined}
          keyboardShouldPersistTaps="handled"
          key={calendar || tab + "-" + day}
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
        >
          {tab === 5 ? (
            <BackupScreen vm={vm} />
          ) : calendar ? (
            <CalendarScreen vm={vm} />
          ) : tab === 0 ? (
            <HomeScreen vm={vm} />
          ) : tab === 1 ? (
            <BuyScreen vm={vm} />
          ) : tab === 2 ? (
            <WeekScreen vm={vm} />
          ) : tab === 4 ? (
            <HistoryScreen vm={vm} />
          ) : (
            <SettingsScreen vm={vm} />
          )}
        </ScrollView>
        </ReportEnd.Provider>
        {!!error && !modal && txt(error, 14, 700, "#b33322")}
        {tab !== 5 && (
          <View
            style={[
              css.row,
              { borderTopWidth: 1, borderColor: "#e1eae6", height: 66 },
            ]}
          >
            {[House, Calculator, ChartColumn].map((Icon, i) => {
              let color = tab === i ? green : muted;
              return (
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: i === tab }}
                  key={i}
                  onPress={() => i === 0 ? vm.goToday() : navigate(i)}
                  style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                    height: 64,
                    gap: 4,
                  }}
                >
                  <Icon
                    size={24}
                    color={color}
                    strokeWidth={tab === i ? 2.5 : 1.8}
                  />
                  {txt(["오늘", "살까 말까", "리포트"][i], 13, 700, color)}
                </Pressable>
              );
            })}
          </View>
        )}
        {modal && <EditSheet vm={vm} />}
      </View>
    </SafeAreaView>
  );
}
