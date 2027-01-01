import { Text, View } from "react-native";
export function ReportBanner({ test }: { test: boolean; unitId?: string }) {
  if (!test) return null;
  return (
    <View
      style={{
        alignItems: "center",
        marginHorizontal: -20,
        marginTop: 24,
        paddingVertical: 16,
        gap: 8,
        borderTopColor: "#e3ebe7",
        borderTopWidth: 1,
      }}
    >
      <Text style={{ fontSize: 12, color: "#53645e" }}>테스트 광고</Text>
      <View
        style={{
          width: 320,
          height: 50,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#eef3f2",
        }}
      >
        <Text>배너 위치 미리보기 · 320 × 50</Text>
      </View>
    </View>
  );
}
