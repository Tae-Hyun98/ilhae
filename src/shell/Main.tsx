import { DayPlanScreen } from "../screens/DayPlanScreen";
import { SetupScreen } from "../screens/SetupScreen";
import { View, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CalendarDays, House, Settings } from "lucide-react-native";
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
  const { css, green, muted, mint, txt, tint } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const { tab, calendar, modal, error, w, day, navigate } = vm;
  if (vm.planning) return <DayPlanScreen key={day} vm={vm} />;
  if (vm.s.onboarding || vm.setup) return <SetupScreen vm={vm} />;
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: mint, alignItems: "center" }}
    >
      <View style={{ flex: 1, width: w, backgroundColor: "white" }}>
        <ScrollView
          key={calendar || tab + "-" + day}
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
        >
          {calendar ? (
            <CalendarScreen vm={vm} />
          ) : tab === 0 ? (
            <HomeScreen vm={vm} />
          ) : tab === 1 ? (
            <HistoryScreen vm={vm} />
          ) : (
            <SettingsScreen vm={vm} />
          )}
        </ScrollView>
        {!!error && !modal && txt(error, 14, 700, "#b33322")}
        <View
          style={[
            css.row,
            { borderTopWidth: 1, borderColor: "#e1eae6", height: 66 },
          ]}
        >
          {[House, CalendarDays, Settings].map((Icon, i) => {
            let color = tab === i ? green : muted;
            return (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: i === tab }}
                key={i}
                onPress={() => navigate(i)}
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
                {txt(["홈", "기록", "설정"][i], 13, 700, color)}
              </Pressable>
            );
          })}
        </View>
        {modal && <EditSheet vm={vm} />}
      </View>
    </SafeAreaView>
  );
}
