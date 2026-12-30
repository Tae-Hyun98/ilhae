import { View, Pressable } from "react-native";
import { ChevronRight, ChevronLeft } from "lucide-react-native";
import { key, local, dateLabel, weekday, monthDates } from "../domain/model";
import { themes } from "../ui/shared";
import { type Workday } from "../application/useWorkday";
export function CalendarScreen({ vm }: { vm: Workday }) {
  const { css, green, ink, muted, txt, button, tint, mint } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const {
    s,
    seek,
    calendar,
    cal,
    month,
    show,
    draft,
    setDraft,
    today,
    day,
    commit,
    navigate,
    jump,
  } = vm;
  const days = monthDates(month),
    isWork = (k: string) => draft[k] ?? weekday(k),
    editMode = calendar === "edit";
  function move(n: number) {
    const d = local(days[0]);
    d.setMonth(d.getMonth() + n);
    show(key(d).slice(0, 7));
  }
  return (
    <View style={css.panel}>
      <View style={css.inline}>
        <Pressable hitSlop={10} onPress={() => cal("")}>
          <ChevronLeft color={ink} />
        </Pressable>
        {txt(editMode ? "출근 날짜 설정" : "날짜 선택", 24, 800)}
      </View>
      {txt(
        editMode
          ? "색이 채워진 날이 출근일이에요. 날짜를 눌러 휴무로 바꿔 보세요."
          : "확인할 날짜를 선택하세요.",
        14,
        500,
        muted,
      )}
      <View style={css.row}>
        <Pressable hitSlop={10} onPress={() => move(-1)}>
          <ChevronLeft color={green} />
        </Pressable>
        {txt(month.replace("-", "년 ") + "월", 20, 700)}
        <Pressable hitSlop={10} onPress={() => move(1)}>
          <ChevronRight color={green} />
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {[
          "일",
          "월",
          "화",
          "수",
          "목",
          "금",
          "토",
          ...Array<string>(local(days[0]).getDay()).fill(""),
          ...days,
        ].map((d: string, i) => (
          <View
            key={i}
            style={{ width: "14.28%", padding: 2, alignItems: "center" }}
          >
            {i < 7 ? (
              txt(d, 14, 500, i === 0 ? "#cf5948" : muted)
            ) : d ? (
              <Pressable
                accessibilityLabel={
                  dateLabel(d) + (isWork(d) ? " 출근" : " 휴무")
                }
                onPress={() =>
                  editMode ? setDraft({ ...draft, [d]: !isWork(d) }) : jump(d)
                }
                style={{
                  width: "100%",
                  aspectRatio: 1,
                  justifyContent: "center",
                  alignItems: "center",
                  borderRadius: 12,
                  borderColor: green,
                  borderWidth: d === day ? 2 : 0,
                  backgroundColor: isWork(d) ? mint : "#f4f6f5",
                }}
              >
                {txt(Number(d.slice(-2)), 16, 700, isWork(d) ? green : muted)}
              </Pressable>
            ) : null}
          </View>
        ))}
      </View>
      {txt(
        "출근 " +
          days.filter(isWork).length +
          "일     휴무 " +
          days.filter((d) => !isWork(d)).length +
          "일",
        15,
        700,
        green,
      )}
      {editMode ? (
        <>
          <View style={css.row}>
            {["평일만", "모두 출근", "모두 휴무"].map((label, i) =>
              button(label, () =>
                setDraft({
                  ...draft,
                  ...Object.fromEntries(
                    days.map((d) => [d, i === 0 ? weekday(d) : i === 1]),
                  ),
                }),
              ),
            )}
          </View>
          {txt(
            "연차는 달력에서 휴무로 표시됩니다. 홈의 근무 형태에서 연차·반차를 선택하세요.",
            14,
            500,
            muted,
          )}
          {button(
            "변경 사항 저장",
            () => {
              if (
                commit({
                  ...s,
                  schedule: draft,
                  leave: Object.fromEntries(
                    Object.entries(s.leave ?? {}).filter(([k]) => !draft[k]),
                  ),
                })
              ) {
                navigate(0);
                seek(null);
              }
            },
            true,
          )}
        </>
      ) : (
        <>
          {button("오늘로 이동", () => jump(today), true)}
          {button("출근 날짜 설정", () => cal("edit"))}
        </>
      )}
    </View>
  );
}
