import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import * as Haptics from "expo-haptics";
import { createExitGuard, exitWindow } from "../domain/interaction";

type Kind = "success" | "error" | "exit";
export type Notice = { text: string; kind: Kind };

async function pulse(kind: Kind) {
  if (Platform.OS === "android") {
    const types = Haptics.AndroidHaptics;
    await Haptics.performAndroidHapticsAsync(
      kind === "success" ? types.Confirm : kind === "error" ? types.Reject : types.Context_Click,
    );
  } else if (Platform.OS === "ios") {
    const types = Haptics.NotificationFeedbackType;
    await Haptics.notificationAsync(kind === "success" ? types.Success : types.Error);
  }
}

export function useFeedback() {
  const [notice, show] = useState<Notice | null>(null);
  const [guard] = useState(createExitGuard);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clear = useCallback(() => {
    guard.cancel();
    clearTimeout(timer.current);
    show(null);
  }, [guard]);
  const notify = useCallback((text: string, kind: Kind = "success") => {
    if (kind !== "exit") guard.cancel();
    clearTimeout(timer.current);
    show({ text, kind });
    timer.current = setTimeout(clear, kind === "exit" ? exitWindow : 2200);
    void pulse(kind).catch(() => {});
  }, [guard, clear]);
  const back = useCallback(() => {
    if (Platform.OS !== "android") return false;
    if (guard.press(Date.now())) {
      clear();
      return false; // Delegate the second press to Android.
    }
    notify("뒤로가기를 한 번 더 누르면 종료돼요", "exit");
    return true;
  }, [guard, clear, notify]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", state => {
      if (state !== "active") clear();
    });
    return () => {
      sub.remove();
      clearTimeout(timer.current);
    };
  }, [clear]);
  return { notice, notify, back, clear };
}
