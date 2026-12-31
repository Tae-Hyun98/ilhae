import { Platform } from "react-native";
import * as N from "expo-notifications";
import { Storage } from "expo-sqlite/kv-store";
import {
  validMinutes,
  changes,
  clicked,
  disabled,
  prefix,
  type Preferences,
  type Reminder,
  type Kind,
} from "../domain/reminders";
export const available = true;
const channelId = "workday-v1";
const storageKey = "workleft.notifications.v1";
export function readPrefs(): Preferences {
  try {
    const p = JSON.parse(Storage.getItemSync(storageKey) ?? "{}");
    return {
      start: p.start === true,
      end: p.end === true,
      before: validMinutes(p.before),
      after: validMinutes(p.after),
    };
  } catch {
    return disabled;
  }
}
export function writePrefs(p: Preferences) {
  Storage.setItemSync(storageKey, JSON.stringify(p));
}
N.setNotificationHandler({
  handleNotification: async (n) => {
    const show = n.request.identifier.startsWith(prefix);
    return {
      shouldShowBanner: show,
      shouldShowList: show,
      shouldPlaySound: show,
      shouldSetBadge: false,
    };
  },
});
async function ensureChannel() {
  if (Platform.OS === "android")
    await N.setNotificationChannelAsync(channelId, {
      name: "출근 및 퇴근 결산",
      importance: N.AndroidImportance.DEFAULT,
    });
}
export async function permitted(ask: boolean) {
  await ensureChannel();
  let p = await N.getPermissionsAsync();
  if (ask && !p.granted && p.canAskAgain)
    p = await N.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
  if (Platform.OS === "android" && Number(Platform.Version) >= 26) {
    const channel = await N.getNotificationChannelAsync(channelId);
    if (channel?.importance === N.AndroidImportance.NONE) return false;
  }
  return p.granted || p.ios?.status === N.IosAuthorizationStatus.PROVISIONAL;
}
let queue: Promise<unknown> = Promise.resolve();
let revision = 0;
export function refresh(plan: Reminder[], enabled: boolean) {
  const seq = ++revision;
  async function run() {
    if (seq !== revision) return null;
    const blocked = enabled && !(await permitted(false));
    const existing = await N.getAllScheduledNotificationsAsync();
    const diff = changes(
      existing.map((n) => n.identifier),
      blocked ? [] : plan,
    );
    for (const id of diff.remove) {
      if (seq !== revision) return null;
      await N.cancelScheduledNotificationAsync(id);
    }
    for (const item of diff.add) {
      if (seq !== revision) return null;
      if (item.at <= Date.now()) continue;
      const start = item.kind === "start";
      await N.scheduleNotificationAsync({
        identifier: item.id,
        content: {
          title: start ? "출근 일정을 확인하세요" : "오늘도 고생하셨어요",
          body: start
            ? "근무 시작 전에 일정과 출근비를 확인해 보세요."
            : "출근비를 확인하고 하루 결산을 마무리해 보세요.",
          sound: "default",
        },
        trigger: {
          type: N.SchedulableTriggerInputTypes.DATE,
          date: new Date(item.at),
          channelId,
        },
      });
    }
    return blocked ? ("blocked" as const) : ("ok" as const);
  }
  const task = queue.then(run, run);
  queue = task;
  return task;
}
export function subscribe(open: (day: string, kind: Kind) => void) {
  let last = "";
  function handle(response: N.NotificationResponse | null) {
    if (!response) return;
    const id = response.notification.request.identifier;
    const target = clicked(id);
    if (!target || last === id) return;
    last = id;
    N.clearLastNotificationResponse();
    open(target.day, target.kind);
  }
  const sub = N.addNotificationResponseReceivedListener(handle);
  handle(N.getLastNotificationResponse());
  return () => sub.remove();
}
