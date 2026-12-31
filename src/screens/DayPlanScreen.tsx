import { minutesText } from "../domain/insights";
import { useState } from "react";
import {
  ScrollView,
  View,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  planDay,
  modes,
  modeFor,
  clock,
  calculate,
  dateLabel,
  paidMinutes,
  rates,
  type Mode,
  type State,
} from "../domain/model";
import { type Workday } from "../application/useWorkday";
import { themes } from "../ui/shared";

export function DayPlanScreen({ vm }: { vm: Workday }) {
  const { css, txt, button, green, ink, mint, muted, tint } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const { day, s, log, plan, seek, cash } = vm;
  const [mode, pick] = useState(modeFor(s, day));
  const [extra, type] = useState(String(log.extra ?? 0));
  const full = mode === "office" || mode === "remote",
    active = mode !== "off" && mode !== "leave";
  let result: State | undefined,
    problem = "";
  try {
    if (full && !/^\d{1,3}$/.test(extra))
      throw Error("추가 근무 시간을 분 단위로 입력해 주세요.");
    result = planDay(s, day, mode, full ? Number(extra) : 0);
  } catch (e) {
    problem = (e as Error).message;
  }
  const record = result?.logs[day],
    shift = record?.shift;
  const save = () => {
    if (result && vm.savePlan(result)) {
      seek(null);
      plan(false);
    }
  };
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: "white", alignItems: "center" }}
    >
      <KeyboardAvoidingView
        style={{ width: vm.w, flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[css.panel, { gap: 16 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={css.row}>
            {txt(dateLabel(day), 16, 700, green)}
            {button("취소", () => plan(false))}
          </View>
          {txt("근무 형태", 26, 800)}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {(Object.keys(modes) as Mode[]).map((m) => (
              <Pressable
                key={m}
                accessibilityRole="radio"
                accessibilityState={{ checked: mode === m }}
                style={{
                  flexBasis: "46%",
                  flexGrow: 1,
                  alignItems: "center",
                  paddingVertical: 16,
                  backgroundColor: mode === m ? green : mint,
                  borderRadius: 14,
                }}
                onPress={() => pick(m)}
              >
                {txt(modes[m], 16, 700, mode === m ? "white" : green)}
              </Pressable>
            ))}
          </View>
          {full && (
            <>
              {txt("퇴근 후 추가 근무 (분)", 16, 700)}
              <TextInput
                keyboardType="number-pad"
                selectTextOnFocus
                accessibilityLabel="추가 근무 분"
                style={[
                  css.tinted,
                  { fontFamily: "P700", fontSize: 20, color: ink },
                ]}
                value={extra}
                onChangeText={type}
                maxLength={3}
              />
              <View style={css.inline}>
                {[0, 30, 60, 120].map((n) => (
                  <View key={n} style={{ flex: 1 }}>
                    {button(n ? n + "분" : "없음", () => type(String(n)))}
                  </View>
                ))}
              </View>
            </>
          )}
          {problem ? (
            txt(problem, 15, 700, "#973023")
          ) : !active ? (
            <View style={css.tinted}>
              {txt(
                "이 날짜의 근무 수입과 비용은 집계에서 제외해요. 기존 기록은 보관합니다.",
                16,
                700,
                green,
              )}
            </View>
          ) : (
            record &&
            shift && (
              <View style={[css.tinted, { gap: 8 }]}>
                {txt(
                  rates[record.rate ?? "monthly"] +
                    " 기준 · " +
                    clock(shift.start * 60) +
                    " – " +
                    clock(shift.end * 60),
                  17,
                  700,
                  green,
                )}
                {txt(
                  "휴게 제외 " + minutesText(paidMinutes(shift)) + " · 출근비 차감 후",
                  14,
                  500,
                  muted,
                )}
                {txt(cash(calculate(record, 86400).end), 29, 800)}
              </View>
            )
          )}
          {txt(
            (mode === "remote"
              ? "재택 전환 시 교통비만 제외해요. "
              : !full && active
                ? "반차는 유급 근무시간을 절반으로 나눠요. "
                : "") + "익일 퇴근도 출근 날짜에 기록합니다.",
            14,
            500,
            muted,
          )}
          {active &&
            log.done &&
            txt(
              "저장하면 기존 결산이 해제됩니다. 금액 확인 후 다시 결산하세요.",
              14,
              700,
              green,
            )}
          {!!vm.error && txt(vm.error, 14, 700, "#973023")}
          {button("근무 형태 저장", save, true)}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
