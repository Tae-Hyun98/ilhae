import { groupAmount, parseAmount } from "../domain/amount";
import {
  View,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { dateLabel, initial, changeBase, original } from "../domain/model";
import { themes } from "../ui/shared";
import { type Workday } from "../application/useWorkday";
export function EditSheet({ vm }: { vm: Workday }) {
  const { css, green, ink, muted, txt, button, row, tint, mint } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const {
    s,
    go,
    label,
    setLabel,
    defaults,
    modal,
    input,
    edit,
    error,
    warn,
    w,
    today,
    day,
    log,
    v,
    canClose,
    cash,
    commit,
    update,
    panel,
    jump,
    editNumber,
  } = vm;
  const numeric =
    modal === "newBase" ||
    modal === "cAdd" ||
    ["salary", "days"].includes(modal) ||
    /^[bc]\d/.test(modal);
  const idx = Number(modal.slice(1));
  return (
    <Modal
      transparent
      animationType="slide"
      visible={!!modal}
      onRequestClose={() => panel("")}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "#092f2566",
        }}
      >
        <Pressable style={{ flex: 1 }} onPress={() => panel("")} />
        <SafeAreaView
          edges={["bottom"]}
          style={{
            maxHeight: "90%",
            width: w,
            alignSelf: "center",
            backgroundColor: "white",
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
          }}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={css.panel}
          >
            <View style={css.row}>
              {txt(
                (
                  {
                    newBase: "기본 출근비 추가",
                    info: "계산 기준",

                    close: "하루 결산",
                    reset: "초기화할까요?",
                    salary: "월 실수령액",
                    days: "월 환산 근무일",
                  } as Record<string, string>
                )[modal] ??
                  (modal.startsWith("d") && modal !== "days"
                    ? "기본 출근비 삭제"
                    : modal === "cAdd"
                      ? "출근비 추가"
                      : (modal.startsWith("b") ? "기본 " : "") +
                        (modal.startsWith("b")
                          ? defaults
                          : (log.labels ?? original))[idx] +
                        " 수정"),
                21,
                800,
              )}
              <Pressable accessibilityRole="button" accessibilityLabel="닫기" style={[css.iconButton, { marginRight: -10 }]} onPress={() => panel("")}>
                <X color={ink} />
              </Pressable>
            </View>
            {/^d\d/.test(modal) ? (
              <>
                {txt(
                  defaults[idx] +
                    " 항목을 삭제할까요? 저장된 날짜의 기록은 유지됩니다.",
                )}
                {button(
                  "삭제하기",
                  () => {
                    if (commit(changeBase(s, defaults[idx], null), "기본 출근비를 삭제했어요")) panel("");
                  },
                  true,
                )}
                {button("취소", () => panel(""))}
              </>
            ) : numeric ? (
              <>
                {(modal === "newBase" || modal === "cAdd") && (
                  <>
                    <TextInput
                      accessibilityLabel="항목 이름"
                      placeholder={
                        modal === "cAdd"
                          ? "항목 이름 (선택) · 주차비 등"
                          : "항목 이름 (예: 주차비)"
                      }
                      placeholderTextColor={muted}
                      maxLength={10}
                      autoFocus={modal === "newBase"}
                      value={label}
                      onChangeText={setLabel}
                      style={[
                        css.tinted,
                        { fontFamily: "P500", fontSize: 18, color: ink },
                      ]}
                    />
                    {modal === "cAdd"
                      ? txt(
                          dateLabel(day) +
                            "에만 추가해요. 이름을 비우면 기타에, 같은 이름은 기존 금액에 더해요.",
                          14,
                          500,
                          muted,
                        )
                      : txt("하루 기본 금액 (원)", 14, 700)}
                  </>
                )}
                <TextInput
                  accessibilityLabel={modal === "days" ? "근무일 수" : "금액 (원)"}
                  placeholder={modal === "cAdd" ? "금액 (원)" : undefined}
                  keyboardType="number-pad"
                  selectTextOnFocus
                  autoFocus={modal !== "newBase"}
                  value={modal === "days" ? input : groupAmount(input)}
                  onChangeText={(t) => {
                    edit(modal === "days" ? t : parseAmount(t, input));
                    warn("");
                  }}
                  style={[
                    css.tinted,
                    { fontFamily: "P700", fontSize: 25, color: ink },
                  ]}
                  maxLength={modal === "days" ? 2 : 11}
                />
                {modal.startsWith("c") && (
                  <View style={css.row}>
                    {(modal === "cAdd"
                      ? [1000, 3000, 5000]
                      : [0, 5000, 10000]
                    ).map((n) =>
                      button(
                        n ? cash(n) : idx === 2 ? "회사 지원" : "오늘 제외",
                        () => edit(String(n)),
                      ),
                    )}
                  </View>
                )}
                {button(
                  modal === "newBase"
                    ? "항목 추가"
                    : modal === "cAdd"
                      ? "비용 추가하기"
                      : modal === "days"
                        ? "일수 적용"
                        : "금액 적용",
                  editNumber,
                  true,
                )}
              </>
            ) : modal === "reset" ? (
              <>
                {txt(
                  "급여 설정, 출근 날짜, 예산, 지출과 결산 기록이 모두 삭제돼요. 백업 없이는 복구할 수 없어요.",
                )}
                {button("취소", () => panel(""))}
                {button(
                  "전체 삭제",
                  () => {
                    if (commit(initial, "기록과 설정을 초기화했어요")) {
                      jump(today);
                      panel("");
                    }
                  },
                  true,
                )}
              </>
            ) : (
              <>
                {txt(dateLabel(day), 15, 700, green)}
                {row("하루 예상 급여", cash(v.end + v.cost))}
                {row("출근비", cash(v.cost))}
                <View style={[css.tinted, { gap: 4 }]}>
                  {txt("출근비 뺀 예상 수입", 15, 700, green)}
                  {txt(cash(v.end), 26, 800)}
                </View>
                {txt(
                  modal === "close"
                    ? log.done ? "결산을 완료했어요." : "저장하면 주간·월간 리포트에 반영돼요."
                    : "월급·연봉은 기본 근무시간으로 환산하고 시급은 유급 시간에 곱합니다. 추가 근무도 같은 단가로 계산하고 무급 휴게는 제외합니다. 하루 출근비를 미리 빼므로 아침에는 음수가 될 수 있어요.",
                  15,
                  500,
                  muted,
                )}
                {modal === "close" && !log.done
                  ? button(
                      "결산하고 리포트 보기",
                      () => {
                        if (canClose && update({ done: true })) {
                          panel("");
                          go(2);
                        }
                      },
                      true,
                    )
                  : button("확인", () => panel(""), true)}
              </>
            )}
            {!!error && txt(error, 14, 700, "#b33322")}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
