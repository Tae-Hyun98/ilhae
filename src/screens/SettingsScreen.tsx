import { PrivacyGuide } from "../components/PrivacyGuide";
import { ReminderSettings } from "../components/ReminderSettings";
import { Preferences } from "../components/Preferences";
import { rates, modeFor, modes } from "../domain/model";
import { standard, clock } from "../domain/model";
import { Linking, View, Pressable } from "react-native";
import { dateLabel } from "../domain/model";
import { themes } from "../ui/shared";
import { type Workday } from "../application/useWorkday";
export function SettingsScreen({ vm }: { vm: Workday }) {
  function openHelp(page: "privacy" | "support") {
    const url = page === "privacy"
      ? "https://tae-hyun98.github.io/ilhae/privacy.html"
      : "https://tae-hyun98.github.io/ilhae/support.html";
    void Linking.openURL(url).catch(() =>
      vm.notify("브라우저를 열 수 없어요. 기본 브라우저 설정을 확인해 주세요.", "error"),
    );
  }
  const { css, muted, txt, button, row, tint, mint } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const {
    s,
    setLabel,
    defaults,
    day,

    cash,
    panel,
    dates,
  } = vm;
  const t = s.shift ?? standard;
  return (
    <View style={[css.panel, { gap: 10 }]}>
      <View style={css.row}>
        {txt("설정", 26, 800)}
        {button("오늘로", () => vm.goToday())}
      </View>
      {button("출근 날짜 설정", () => dates("edit"), true)}

      {row(dateLabel(day), modes[modeFor(s, day)], () => vm.plan(true))}
      <View style={{ marginTop: 8 }}>{txt("급여 기준", 20, 800)}</View>
      {row(
        "급여 유형",
        rates[s.rate ?? "monthly"] + " · " + cash(s.salary),
        () => vm.setSetup(true),
      )}
      {s.rate !== "hourly" &&
        row("월 환산 근무일", s.days + "일", () => vm.setSetup(true))}
      {row(
        "근무시간 설정",
        clock(t.start * 60) + " – " + clock(t.end * 60),
        () => vm.setSetup(true),
      )}
      {txt(
        t.pause
          ? "무급 휴게 " +
              clock(t.pause[0] * 60) +
              " – " +
              clock(t.pause[1] * 60)
          : "휴게 없음",
        14,
        500,
        muted,
      )}
      {txt("기존 기록의 근무 기준은 유지돼요.", 14, 500, muted)}
      <View style={{ marginTop: 8 }}>{txt("기본 출근비", 20, 800)}</View>
      {defaults.map((n, i) =>
        n && i !== 3 ? (
          <View key={n} style={css.row}>
            <View style={{ flex: 1 }}>
              {row(n, cash(s.base[i]), () => panel("b" + i, String(s.base[i])))}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={n + " 삭제"}
              style={{ padding: 12, minHeight: 48, justifyContent: "center" }}
              onPress={() => panel("d" + i)}
            >
              {txt("삭제", 14, 700, "#b33322")}
            </Pressable>
          </View>
        ) : null,
      )}
      {button("＋ 기본 출근비 추가", () => {
        setLabel("");
        panel("newBase");
      })}
      {txt(
        "변경한 급여와 기본 비용은 아직 저장하지 않은 날짜에 적용됩니다. 금액은 추정치이며 기록은 이 기기에 저장됩니다.",
        14,
        500,
        muted,
      )}
      <Preferences vm={vm} />
      <ReminderSettings vm={vm} />
      {txt("데이터 관리", 20, 800)}
      {button("백업 및 내보내기", () => vm.navigate(5), true)}
      <PrivacyGuide theme={s.theme} />
      {txt("도움말 및 지원", 20, 800)}
      <View style={css.tinted}>
        {row("개인정보처리방침", "웹에서 보기 ↗", () => openHelp("privacy"))}
        {row("고객지원", "웹에서 보기 ↗", () => openHelp("support"))}
      </View>
      {vm.reportAds.available && <View style={css.tinted}>
        {row("리포트 광고로 응원하기", vm.reportAds.busy ? "확인 중" :
          vm.reportAds.enabled ? "켜짐" : "꺼짐", () => void vm.reportAds.choose())}
        {txt("이번 실행 동안 결산이 있는 리포트 끝에 비개인화 배너를 요청해요. Google이 IP 주소와 기기 정보 등을 처리할 수 있어요. 꺼도 모든 기능을 쓸 수 있어요.", 14, 500, muted)}
        {vm.reportAds.privacy && button("광고 개인정보 선택", () => void vm.reportAds.choose(true))}
        {vm.reportAds.error && txt("광고 이용 조건을 확인하지 못해 광고를 껐어요.", 14, 500, muted)}
      </View>}
      {vm.allowTestAds && <View style={css.tinted}>
        {row("테스트 광고", vm.testAds ? "켜짐" : "꺼짐", () =>
          vm.setTestAds(!vm.testAds),
        )}
        {txt(
          "이번 실행 동안 결산이 있는 리포트 하단에만 표시해요. 설치 앱은 Google에 테스트 광고를 요청하고, 웹과 Expo Go는 위치만 보여줘요.",
          14,
          500,
          muted,
        )}
      </View>}
      {button("기록 및 설정 초기화", () => panel("reset"))}
    </View>
  );
}
