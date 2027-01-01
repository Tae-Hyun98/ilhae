import { View, Pressable } from "react-native";
import { themes, themeNames } from "../ui/shared";
import type { Workday } from "../application/useWorkday";
export function Preferences({ vm }: { vm: Workday }) {
  const { s, commit } = vm;
  const current = s.theme ?? "mint";
  const { css, txt } = themes[current] ?? themes.mint;
  return (
    <View style={{ gap: 10, marginVertical: 4 }}>
      {txt("화면 테마", 18, 800)}
      <View style={css.inline}>
        {(Object.keys(themes) as (keyof typeof themes)[]).map((k) => {
          const active = current === k;
          return (
            <Pressable
              key={k}
              onPress={() => !active && commit({ ...s, theme: k }, "테마를 변경했어요")}
              accessibilityRole="radio"
              accessibilityLabel={themeNames[k]}
              accessibilityState={{ checked: active }}
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                minHeight: 48,
                borderRadius: 14,
                backgroundColor: themes[k].mint,
                borderColor: themes[k].green,
                borderWidth: active ? 2 : 0,
              }}
            >
              {txt(
                (active ? "✓ " : "") + themeNames[k],
                15,
                700,
                themes[k].green,
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
