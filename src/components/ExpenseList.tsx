import { View, Pressable, Image } from "react-native";
import { ChevronRight, ReceiptText } from "lucide-react-native";
import { original } from "../domain/model";
import { themes } from "../ui/shared";
import { type Workday } from "../application/useWorkday";
export function ExpenseList({ vm }: { vm: Workday }) {
  const { css, green, muted, img, txt, tint, mint } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const { log, v, cash, cost } = vm;
  return (
    <>
      <View style={[css.row, css.tinted]}>
        {txt("오늘 출근비", 17, 700)}
        {txt(cash(v.cost), 19, 800)}
      </View>
      {(log.labels ?? original).map((name, i) =>
        !name || (i === 3 && !log.costs[3]) ? null : (
          <Pressable
            key={name}
            style={[css.row, css.line, { paddingVertical: 8 }]}
            onPress={() => cost(i)}
          >
            <View style={css.inline}>
              {i < 3 ? (
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    overflow: "hidden",
                  }}
                >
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
                </View>
              ) : (
                <ReceiptText color={green} />
              )}
              {txt(name, 16, 700)}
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
