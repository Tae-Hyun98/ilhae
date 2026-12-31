import { View, Text, Pressable, StyleSheet } from "react-native";
import { ChevronRight } from "lucide-react-native";

function createTheme(
  green: string,
  ink: string,
  muted: string,
  mint: string,
  tint: string,
) {
  const img = require("../../assets/art.png");
  const txt = (s: React.ReactNode, size = 16, weight = 500, color = ink) => (
    <Text
      allowFontScaling
      maxFontSizeMultiplier={1.25}
      style={{
        fontSize: size >= 13 && size <= 16 ? size + 1 : size,
        flexShrink: 1,
        fontFamily: "P" + weight,
        color,
        letterSpacing: -size * 0.035,
      }}
    >
      {s}
    </Text>
  );
  function button(title: string, run: () => void, primary = false) {
    return (
      <Pressable
        key={title}
        accessibilityRole="button"
        style={({ pressed }) => [
          primary ? css.primary : css.chip,
          { opacity: pressed ? 0.65 : 1 },
        ]}
        onPress={run}
      >
        {txt(title, primary ? 17 : 14, 700, primary ? "white" : green)}
      </Pressable>
    );
  }
  function row(label: string, value: string, run?: () => void) {
    return (
      <Pressable
        key={label}
        accessibilityRole={run ? "button" : undefined}
        disabled={!run}
        onPress={run}
        style={[css.row, css.line]}
      >
        {txt(label, 16, 700)}
        <View style={[css.inline, { flexShrink: 1 }]}>
          {txt(value, 16, 700, run ? green : ink)}
          {run && <ChevronRight size={18} color={muted} />}
        </View>
      </Pressable>
    );
  }
  const css = StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    iconButton: {
      width: 48,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
    },
    inline: { flexDirection: "row", alignItems: "center", gap: 8 },
    panel: { padding: 20, gap: 16, paddingBottom: 28 },
    line: {
      minHeight: 48,
      gap: 8,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderColor: "#e8efec",
    },
    primary: {
      backgroundColor: green,
      paddingVertical: 16, paddingHorizontal: 12,
      alignItems: "center",
      borderRadius: 16,
    },
    chip: {
      paddingHorizontal: 10,
      minHeight: 48,
      justifyContent: "center",
      paddingVertical: 13,
      backgroundColor: mint,
      borderRadius: 12,
      alignItems: "center",
    },
    tinted: { padding: 16, backgroundColor: tint, borderRadius: 16 },
  });

  return { css, green, ink, muted, mint, tint, txt, button, row, img };
}
export const themes = {
  mint: createTheme("#006653", "#0b2422", "#506b64", "#def8f1", "#f0f7f4"),
  blue: createTheme("#2256a3", "#112644", "#495f80", "#e0eeff", "#f1f6ff"),
  plum: createTheme("#70418b", "#342039", "#705675", "#f2e5fc", "#f9f3fc"),
};
export const themeNames = { mint: "민트", blue: "블루", plum: "라일락" };
