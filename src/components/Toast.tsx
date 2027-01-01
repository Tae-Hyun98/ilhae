import { useEffect } from "react";
import { AccessibilityInfo, Platform, Text, View } from "react-native";
import { CheckCircle2, AlertCircle, ArrowLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Notice } from "../application/useFeedback";

export function Toast({ notice, tabs }: { notice: Notice; tabs: boolean }) {
  const { bottom } = useSafeAreaInsets();
  const Icon = notice.kind === "exit" ? ArrowLeft : notice.kind === "error" ? AlertCircle : CheckCircle2;
  useEffect(() => {
    if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(notice.text);
  }, [notice]);
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 14, right: 14,
      bottom: bottom + (tabs ? 78 : 18), alignItems: "center" }}>
      <View accessible accessibilityLabel={notice.text} accessibilityLiveRegion="polite"
        style={{ flexDirection: "row", alignItems: "center", gap: 9, maxWidth: 416,
          borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16,
          backgroundColor: notice.kind === "error" ? "#862d25" : "#122e29" }}>
        <Icon color={notice.kind === "success" ? "#89f5cf" : "white"} size={20} />
        <Text style={{ color: "white", fontFamily: "P700", flexShrink: 1, fontSize: 15 }}>{notice.text}</Text>
      </View>
    </View>
  );
}
