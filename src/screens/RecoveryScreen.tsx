import { useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { sendFile } from "../data/files";
import { load } from "../data/storage";
import { exportFile } from "../data/transfer";

const reasons = {
  storage: "저장된 기록을 열 수 없어요",
  fonts: "글꼴을 불러오지 못했어요",
  render: "화면을 표시할 수 없어요",
};
type Props = { reason: keyof typeof reasons; retry: () => void };

// Deliberately avoid the font, theme and workday hooks used by the main screen.
export function RecoveryScreen({ reason, retry }: Props) {
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, say] = useState("");
  async function backup() {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      const state = load();
      if (state.onboarding) {
        say("백업할 기록을 확인하지 못했어요.");
        return;
      }
      say(await sendFile(exportFile(state, "backup")));
    } catch {
      say("백업을 만들지 못했어요. 앱을 삭제하지 말고 저장 공간을 확인해 주세요.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  const action = (title: string, press: () => void, primary = false) => (
    <Pressable accessibilityRole="button" disabled={busy} onPress={press}
      style={{ minHeight: 52, padding: 14, backgroundColor: primary ? "#006653" : "#def8f1",
        opacity: busy ? 0.6 : 1, borderRadius: 14, alignItems: "center" }}>
      <Text style={{ fontSize: 16, fontWeight: "700", color: primary ? "white" : "#006653" }}>{title}</Text>
    </Pressable>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 22 }}>
        <View style={{ width: "100%", maxWidth: 410, gap: 16 }}>
          <Text style={{ fontWeight: "800", fontSize: 18, color: "#000" }}>일해서뭐남지</Text>
          <Text accessibilityRole="header" style={{ fontSize: 24, fontWeight: "700", color: "#102c29" }}>{reasons[reason]}</Text>
          <Text style={{ fontSize: 16, lineHeight: 24, color: "#35564e" }}>
            {reason === "storage"
              ? "기록을 초기화하지 않았어요. 저장 공간과 앱 버전을 확인한 뒤 다시 시도해 주세요. 앱을 삭제하거나 데이터를 지우면 기록을 잃을 수 있어요."
              : "마지막으로 저장한 기록에서 다시 시작할 수 있어요. 저장하지 않은 입력은 사라질 수 있어요."}
          </Text>
          {action("다시 시도", retry, true)}
          {reason !== "storage" && (
            <>
              {action(busy ? "백업 준비 중…" : "저장된 기록 백업", backup)}
              <Text style={{ color: "#35564e", lineHeight: 21 }}>백업 파일은 암호화되지 않아요. 본인만 접근할 수 있는 곳에 보관하세요.</Text>
            </>
          )}
          {!!message && <Text accessibilityLiveRegion="polite" style={{ color: "#006653" }}>{message}</Text>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
