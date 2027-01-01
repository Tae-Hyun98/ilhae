import Constants from "expo-constants";
import { View, Pressable, Switch, Linking } from "react-native";
import { themes } from "../ui/shared";
import { planReminders, minutes, type Kind } from "../domain/reminders";
import type { Workday } from "../application/useWorkday";
export function ReminderSettings({ vm }: { vm: Workday }) {
  const { css, txt, green, muted, button } = themes[vm.s.theme ?? "mint"];
  const { prefs, available, status, busy, toggle, retry } = vm.reminders;
  const host = Constants.executionEnvironment === "storeClient" ? "Expo Go" : "일해서뭐남지";
  const plan = planReminders(vm.s, prefs, new Date());
  function option(k: Kind, title: string) {
    const item = plan.find((x) => x.kind === k);
    const date = item && new Date(item.at);
    const label = date
      ? date.toLocaleString("ko-KR", {
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      : "예정된 근무 없음";
    const start = k === "start";
    const current = (start ? prefs.before : prefs.after) ?? 0;
    return (
      <>
      <View style={[css.row, { gap: 12, minHeight: 56 }]}>
        <View style={{ flex: 1, gap: 4 }}>
          {txt(title, 16, 700)}
          {txt(
            prefs[k] && !status
              ? (date ? "다음 알림 · " + label : label)
              : k === "start"
                ? "출근 시각에 일정 확인"
                : "퇴근 시각에 미결산 알림",
            14,
            500,
            muted,
          )}
        </View>
        <Switch
          accessibilityLabel={title}
          disabled={busy || !available}
          value={prefs[k]}
          onValueChange={() => toggle(k)}
          trackColor={{ true: green }}
        />
      </View>
      {available && prefs[k] && (
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          {minutes.map((value) => {
            const selected = value === current;
            const text = value ? value + (start ? "분 전" : "분 후") : "정시";
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityLabel={title + " " + text}
                accessibilityState={{ checked: selected }}
                disabled={busy}
                onPress={() => vm.reminders.adjust(k, value)}
                style={[css.chip, { flexGrow: 1, paddingHorizontal: 6,
                  borderWidth: 1, borderColor: selected ? green : "transparent" }]}
              >
                {txt((selected ? "✓ " : "") + text, 14, 700)}
              </Pressable>
            );
          })}
        </View>
      )}
      </>
    );
  }
  return (
    <View style={[css.tinted, { gap: 8 }]}>
      {txt("근무 알림", 19, 800)}
      {available && vm.reminders.permission === "allowed" && txt(
        "기기 알림 허용됨 · 아래에서 알림을 각각 켜거나 끌 수 있어요.", 14, 500, muted,
      )}
      {available && vm.reminders.permission === "checking" &&
        txt("기기 알림 권한을 확인하고 있어요.", 14, 500, muted)}
      {option("start", "출근 알림")}
      {option("end", "퇴근 · 결산 알림")}
      {!available ? (
        txt("알림은 Android·iOS 설치 앱에서 설정할 수 있어요.", 14, 500, muted)
      ) : (
        <>
          {txt(
            "휴무·연차와 결산한 날은 제외해요. 알림에는 금액이 표시되지 않아요. 앱을 열 때마다 오늘부터 28일간의 일정을 예약해요.",
            14,
            500,
            muted,
          )}
          {status === "blocked" && (
            <>
              {txt(
                vm.reminders.permission === "channel"
                  ? host + "의 알림 설정에서 ‘출근 및 퇴근 결산’ 알림 카테고리를 켜 주세요."
                  : host + "의 알림 권한이 꺼져 있어요. 기기 설정에서 알림을 허용해 주세요.",
                14,
                700,
                green,
              )}
              {vm.reminders.permission === "requestable" && !busy &&
                button("알림 권한 요청", () => void vm.reminders.requestPermission(), true)}
              {button("기기 알림 설정 열기", () => {
                void Linking.openSettings().catch(retry);
              })}
            </>
          )}
          {status === "error" && (
            <>
              {txt(vm.reminders.permission === "error" ? "기기 권한이나 알림 설정을 확인할 수 없어요." : "알림 예약을 확인할 수 없어요.", 14, 700, green)}
              {button("다시 시도", retry)}
            </>
          )}
        </>
      )}
    </View>
  );
}
