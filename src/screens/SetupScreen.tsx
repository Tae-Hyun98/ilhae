import { PrivacyGuide } from "../components/PrivacyGuide";
import { groupAmount, parseAmount } from "../domain/amount";
import { overnight } from "../domain/overnight";
import { rates, type Rate, dailyPay } from "../domain/model";
import { Pressable } from "react-native";
import { useState } from "react";
import {
  View,
  ScrollView,
  TextInput,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  clock,
  minutes,
  paidMinutes,
  standard,
  type Shift,
} from "../domain/model";
import { type Workday } from "../application/useWorkday";
import { themes } from "../ui/shared";

export function SetupScreen({ vm }: { vm: Workday }) {
  const { css, txt, button, green, muted, mint, ink, tint } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const { s, commit, setSetup, seek } = vm;
  const [rate, select] = useState<Rate>(s.rate ?? "monthly");
  const [amounts, setAmounts] = useState<Record<Rate, string>>({
    monthly: "",
    annual: "",
    hourly: "",
  });
  const t = s.shift ?? standard;
  const [fields, setFields] = useState([
    String(s.salary),
    String(s.days),
    ...[t.start, t.end, ...(t.pause ?? [720, 780])].map((x) =>
      clock((x % 1440) * 60),
    ),
  ]);
  const [pause, toggle] = useState(!!t.pause);
  const [err, setErr] = useState("");
  const salary = Number(fields[0]),
    days = rate === "hourly" ? s.days : Number(fields[1]);
  let shift: Shift | undefined,
    paid = 0,
    problem = "";
  try {
    if (!/^\d{1,9}$/.test(fields[0]) || salary < 1)
      throw Error("급여는 1~999,999,999원으로 입력해 주세요.");
    if (
      rate !== "hourly" &&
      (!/^\d{1,2}$/.test(fields[1]) || days < 1 || days > 31)
    )
      throw Error("환산 근무일은 1~31일로 입력해 주세요.");
    shift = overnight({
      start: minutes(fields[2]),
      end: minutes(fields[3]),
      pause: pause ? [minutes(fields[4]), minutes(fields[5])] : null,
    });
    paid = paidMinutes(shift);
  } catch (e) {
    problem = (e as Error).message;
  }
  function finish(sample = false) {
    if (!sample && problem) {
      setErr(problem);
      return;
    }
    if (
      commit(
        sample
          ? { ...s, onboarding: false }
          : { ...s, rate, salary, days, shift, onboarding: false },
        sample ? "예시 설정으로 시작해요" : "급여와 근무시간을 저장했어요",
      )
    ) {
      setSetup(false);
      seek(null);
    }
  }
  function field(i: number, title: string) {
    return (
      <View style={{ flex: 1, gap: 6 }}>
        {txt(title, 14, 700, muted)}
        <TextInput
          accessibilityLabel={title}
          style={{
            color: ink,
            fontSize: 19,
            fontFamily: "P700",
            backgroundColor: tint,
            padding: 13,
            borderRadius: 12,
          }}
          value={i === 0 ? groupAmount(fields[i]) : fields[i]}
          selectTextOnFocus
          keyboardType={i < 2 ? "number-pad" : "numbers-and-punctuation"}
          maxLength={i === 0 ? 11 : i === 1 ? 2 : 5}
          onChangeText={(x) => {
            setFields(
              fields.map((f, j) =>
                i === j ? (i === 0 ? parseAmount(x, f) : x) : f,
              ),
            );
            setErr("");
          }}
        />
      </View>
    );
  }
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: "white", alignItems: "center" }}
    >
      <KeyboardAvoidingView
        style={{ width: vm.w, flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[css.panel, { gap: 16 }]}
        >
          {txt("일해서뭐남지", 18, 800, "#000000")}
          {txt(
            s.onboarding ? "하루에 얼마가 남을까요?" : "급여와 근무시간",
            25,
            800,
          )}
          {txt(
            s.onboarding
              ? "급여와 근무시간을 입력하면 출근비를 뺀 수입과 지출에 쓴 시간을 계산해요."
              : "변경한 기준은 아직 기록하지 않은 날부터 적용돼요.",
            15,
            500,
            muted,
          )}
          <View style={css.inline}>
            {(Object.keys(rates) as Rate[]).map((r) => (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ checked: r === rate }}
                key={r}
                style={{
                  flex: 1,
                  padding: 14,
                  borderRadius: 13,
                  alignItems: "center",
                  backgroundColor: r === rate ? green : mint,
                }}
                onPress={() => {
                  if (r === rate) return;
                  setAmounts({ ...amounts, [rate]: fields[0] });
                  setFields([amounts[r], ...fields.slice(1)]);
                  select(r);
                  setErr("");
                }}
              >
                {txt(rates[r], 16, 700, r === rate ? "white" : green)}
              </Pressable>
            ))}
          </View>
          <View style={{ gap: 12 }}>
            {field(0, rates[rate] + " (원)")}
            {rate !== "hourly" && (
              <>
                {field(1, "월 환산 근무일")}
                {txt("하루 급여를 계산할 때 쓰는 일수예요. 실제 출근일은 설정에서 따로 골라요.", 14, 500, muted)}
              </>
            )}
          </View>
          <View style={css.inline}>
            {field(2, "출근")}
            {field(3, "퇴근")}
          </View>
          <View style={css.row}>
            {txt("무급 휴게시간", 16, 700)}
            <Switch
              accessibilityLabel="무급 휴게시간"
              trackColor={{ true: green }}
              value={pause}
              onValueChange={(v) => {
                toggle(v);
                setErr("");
              }}
            />
          </View>
          {pause && (
            <View style={css.inline}>
              {field(4, "휴게 시작")}
              {field(5, "휴게 종료")}
            </View>
          )}
          {txt(
            "08:30 또는 0830처럼 입력하세요. 퇴근 시각이 출근보다 이르면 다음 날로 계산해요.",
            14,
            500,
            muted,
          )}
          <View style={[css.tinted, { backgroundColor: mint, gap: 6 }]}>
            {problem ? (
              txt(problem, 15, 700, "#963322")
            ) : (
              <>
                {txt(
                  "출근비 차감 전 · 근무 " +
                    Math.floor(paid / 60) +
                    "시간 " +
                    (paid % 60) +
                    "분",
                  14,
                  700,
                  green,
                )}
                {shift!.end >= 1440 &&
                  txt(
                    "익일 " + clock((shift!.end % 1440) * 60) + " 퇴근",
                    15,
                    700,
                    green,
                  )}
                {txt(vm.cash(dailyPay(rate, salary, days, shift!)), 28, 800)}
              </>
            )}
          </View>
          {s.onboarding &&
            txt(
              "기본 출근비는 17,500원이에요. 설정에서 항목을 바꾸거나 삭제할 수 있어요.",
              14,
              500,
              muted,
            )}
          {s.onboarding && vm.reminders.available && txt(
            "알림을 허용하면 출근 30분 전에 출근 알림을, 퇴근 정시에 결산 알림을 보내요. 설정에서 각각 끌 수 있고, 허용하지 않아도 앱을 쓸 수 있어요.",
            14, 500, muted,
          )}
          {!!(vm.error || err) && txt(vm.error || err, 14, 700, "#952020")}
          {button(
            s.onboarding ? "시작하기" : "변경 사항 저장",
            () => finish(),
            true,
          )}
          {s.onboarding && <PrivacyGuide theme={s.theme} />}
          {s.onboarding && button("백업에서 복원", () => vm.navigate(5))}
          {button(s.onboarding ? "예시로 둘러보기" : "취소", () =>
            s.onboarding ? finish(true) : setSetup(false),
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
