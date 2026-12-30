import Slider from "@react-native-community/slider";
import { View, Pressable } from "react-native";
import { RotateCcw } from "lucide-react-native";
import { clock } from "../domain/model";
import { themes } from "../ui/shared";
import { type Workday } from "../application/useWorkday";
export function TimeRuler({ vm }: { vm: Workday }) {
  const { css, green, muted, txt, tint, mint } =
    themes[vm.s.theme ?? "mint"] ?? themes.mint;
  const { preview, seek, w, min, pct } = vm;
  return (
    <View style={{ marginTop: 12, marginBottom: 4 }}>
      <View style={{ height: 64 }}>
        <View
          style={{
            position: "absolute",
            left: Math.min(w - 140, Math.max(0, (w - 40) * pct - 50)),
            backgroundColor: green,
            borderRadius: 11,
            width: 100,
            alignItems: "center",
            paddingVertical: 5,
          }}
        >
          {txt(clock(min * 60), 15, 700, "white")}
        </View>
        <View
          style={[
            css.row,
            { height: 28, alignItems: "flex-end", marginTop: 34 },
          ]}
        >
          {Array.from({ length: 61 }, (_, i) => (
            <View
              key={i}
              style={{
                backgroundColor: i / 60 <= pct ? green : "#c9dcd6",
                width: 2,
                borderRadius: 2,
                height: i % 6 === 0 ? 26 : i % 3 === 0 ? 20 : 15,
              }}
            />
          ))}
        </View>
        <View
          style={{
            position: "absolute",
            top: 30,
            height: 34,
            left: pct * 100 + "%",
            width: 4,
            borderRadius: 3,
            backgroundColor: green,
          }}
        />
        <Slider
          accessibilityLabel="밀어서 예상액 보기"
          style={{
            position: "absolute",
            left: -15,
            right: -15,
            top: 0,
            height: 66,
            opacity: 0.01,
          }}
          minimumValue={vm.lo}
          maximumValue={vm.hi}
          step={1}
          value={min}
          onValueChange={(n) => seek(Math.round(n))}
        />
      </View>
      <View style={[css.row, { height: 39 }]}>
        <Pressable hitSlop={8} onPress={() => seek(vm.lo)}>
          {txt(clock(vm.lo * 60), 13, 700, muted)}
        </Pressable>
        {preview !== null ? (
          <Pressable style={css.inline} onPress={() => seek(null)}>
            <RotateCcw size={15} color={green} />
            {txt("미리보기 종료", 14, 700, green)}
          </Pressable>
        ) : (
          txt("밀어서 예상액 보기", 13, 500, muted)
        )}
        <Pressable hitSlop={8} onPress={() => seek(vm.hi)}>
          {txt(clock(vm.hi * 60), 13, 700, muted)}
        </Pressable>
      </View>
    </View>
  );
}
