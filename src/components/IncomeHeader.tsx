import { View, Text, Pressable, Image } from "react-native";
import { ChevronDown, CircleCheck, Clock3 } from "lucide-react-native";
import { dateLabel, clock } from "../domain/model";
import { themes } from "../ui/shared";
import { type Workday } from "../application/useWorkday";
export function IncomeHeader({ vm }: { vm: Workday }) {
  const { css, green, ink, muted, mint, img, txt, tint } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const {
    s,
    preview,
    w,
    scale,
    day,
    on,
    sec,
    v,
    canClose,
    cash,
    panel,
    dates,
  } = vm;
  const title = (
    <View style={[css.row, { height: 52, paddingHorizontal: 20 }]}>
      {txt("일해서뭐남지", 22, 800, green)}
    </View>
  );
  const date = (
    <View style={css.inline}>
      <Pressable onPress={() => dates("pick")} hitSlop={8} style={css.inline}>
        {txt(dateLabel(day), 14, 700, muted)}
        <ChevronDown color={muted} size={15} />
      </Pressable>
      <View
        style={{
          backgroundColor: !on
            ? "#ffedbd"
            : sec >= vm.hi * 60
              ? "#354571"
              : green,
          paddingVertical: 4,
          paddingHorizontal: 10,
          borderRadius: 15,
        }}
      >
        {txt(
          !on ? (vm.s.leave?.[day] ? "연차" : "휴무") : v.status,
          12,
          700,
          on ? "white" : "#865207",
        )}
      </View>
    </View>
  );
  const before = sec < vm.shift.start * 60;
  const amount = cash(before ? v.end : v.net);
  return (
    <View style={{ backgroundColor: mint, paddingBottom: 32 }}>
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          right: 12,
          top: 62,
          width: w * 0.365,
          height: w * 0.365,
          borderRadius: w,
          borderColor: "white",
          borderWidth: 3,
          overflow: "hidden",
        }}
      >
        <Image
          source={img}
          style={{
            position: "absolute",
            right: -w * 0.025,
            top: -w * 0.235,
            width: w,
            height: (w * 1846) / 852,
          }}
        />
      </View>
      {title}
      <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
        {date}
        {on ? (
          <>
            <Pressable
              accessibilityLabel="계산 기준 보기"
              onPress={() => panel("info")}
              style={{ width: "58%", marginTop: 9 }}
            >
              {txt(
                before
                  ? "퇴근 후 남을 돈"
                  : preview !== null
                    ? clock(sec) + " 예상 수입"
                    : canClose
                      ? "출근비 뺀 하루 수입"
                      : "출근비 빼고 남은 돈",
                17,
                700,
              )}
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={{
                  fontFamily: "P800",
                  fontSize: Math.min(46 * scale, (335 * scale) / amount.length),
                  color: ink,
                  letterSpacing: -1.6,
                  height: 68 * scale,
                  lineHeight: 68 * scale,
                }}
              >
                {amount}
              </Text>
              <View style={[css.inline, { gap: 5 }]}>
                {v.cost <= v.gross ? (
                  <CircleCheck size={18} color={green} />
                ) : (
                  <Clock3 size={18} color={green} />
                )}
                {txt(
                  v.recovery.replace(" 회수 예정", " 출근비 회수 예정"),
                  13 * scale,
                  700,
                  green,
                )}
              </View>
            </Pressable>
            <View style={{ marginTop: 16, gap: 6 }}>
              <View style={[css.row, { gap: 6 }]}>
                {txt(
                  (before ? "하루 급여 " : "번 돈 ") +
                    cash(before ? v.end + v.cost : v.gross),
                  15,
                  700,
                  ink,
                )}
                {txt("−", 17, 800, green)}
                {txt("출근비 " + cash(v.cost), 15, 700, ink)}
              </View>
              {!before && !canClose && (
                <View style={[css.row, { gap: 8 }]}>
                  {txt("퇴근할 때 남을 돈", 14, 500, muted)}
                  {txt(cash(v.end), 17, 800, green)}
                </View>
              )}
            </View>
          </>
        ) : (
          <View style={{ minHeight: 154, paddingTop: 18, gap: 8 }}>
            {txt("쉬는 날이에요", 26, 800)}
            {txt("급여와 출근비는\n계산하지 않아요.", 16, 500, muted)}
          </View>
        )}
      </View>
    </View>
  );
}
