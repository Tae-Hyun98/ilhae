import { View, Pressable, Image } from "react-native";
import { ChevronRight, ReceiptText } from "lucide-react-native";
import { original, costTime } from "../domain/model";
import { themes } from "../ui/shared";
import { type Workday } from "../application/useWorkday";
export function ExpenseList({ vm }: { vm: Workday }) {
  const { css, green, muted, img, txt, tint, mint } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const { log, v, cash, cost } = vm;
  return (
    <>
      <View style={[css.row, css.tinted, { gap: 6, padding: 12 }]}>
        <View style={{ gap: 4, flex: 1 }}>
          {txt("출근비 " + cash(v.cost), 17, 800)}
          {txt(
            v.cost ? costTime(log, v.cost) + " 일한 금액" : "출근비가 없어요",
            14,
            500,
            muted,
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="비용 추가"
          onPress={() => cost(-1)}
          style={[
            css.primary,
            {
              paddingVertical: 0,
              paddingHorizontal: 12,
              minHeight: 48,
              justifyContent: "center",
            },
          ]}
        >
          {txt("＋ 비용 추가", 14, 700, "white")}
        </Pressable>
      </View>
      {(log.labels ?? original).map((name, i) =>
        !name || (i === 3 && !log.costs[3]) ? null : (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={name + " 비용 수정"}
            accessibilityValue={{ text: cash(log.costs[i]) }}
            style={[css.row, css.line, { minHeight: 65, paddingVertical: 8 }]}
            onPress={() => cost(i)}
          >
            <View style={[css.inline, { flex: 1 }]}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  overflow: "hidden",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: i >= 3 ? mint : "transparent",
                }}
              >
                {i < 3 ? (
                  <Image
                    source={img}
                    style={{
                      position: "absolute",
                      width: 330,
                      height: 715,
                      left: -19,
                      top: -[399, 464, 530][i],
                    }}
                  />
                ) : (
                  <ReceiptText color={green} size={26} />
                )}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                {txt(name, 16, 700)}
                {txt(
                  log.costs[i]
                    ? "약 " + costTime(log, log.costs[i]) + " 근무"
                    : "비용 없음",
                  13,
                  500,
                  muted,
                )}
              </View>
            </View>
            <View style={css.inline}>
              {txt(cash(log.costs[i]), 17, 700)}
              <ChevronRight size={18} color={muted} />
            </View>
          </Pressable>
        ),
      )}
    </>
  );
}
