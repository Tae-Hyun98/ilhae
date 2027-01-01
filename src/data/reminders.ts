import { reminderCopy } from "../domain/reminderCopy";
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
// An explicit choice to disable both reminders is still a saved preference.
export function hasPrefs() {
  return Storage.getItemSync(storageKey) !== null;
}
export function clearPrefs() {
  Storage.removeItemSync(storageKey);
}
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
const promptKey = "workleft.notifications.prompt.v1";
type Access = "allowed" | "requestable" | "blocked" | "channel";
let initialRequest: Promise<Access> | undefined;

// A foreground transition from the OS dialog must not start another prompt.
export function initialPermission() {
  if (!initialRequest) {
    initialRequest = access("initial").finally(() => { initialRequest = undefined; });
  }
  return initialRequest;
}
export async function permitted(ask: boolean) {
  return (await access(ask)) === "allowed";
}
async function access(ask: boolean | "initial"): Promise<Access> {
  await ensureChannel();
  let p = await N.getPermissionsAsync();
  const provisional = p.ios?.status === N.IosAuthorizationStatus.PROVISIONAL;
  // Android 13+ may report denied before the first OS prompt.
  const first = ask === "initial" && !p.granted && p.canAskAgain &&
    (p.status === "undetermined" || (Platform.OS === "android" && Number(Platform.Version) >= 33)) &&
    Storage.getItemSync(promptKey) !== "1";
  if ((ask === true || first) && !p.granted && !provisional && p.canAskAgain) {
    p = await N.requestPermissionsAsync({
      android: {},
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
    // Dismissing the Android dialog can leave status undetermined.
    Storage.setItemSync(promptKey, "1");
  }
  if (!p.granted && p.ios?.status !== N.IosAuthorizationStatus.PROVISIONAL)
    return p.canAskAgain ? "requestable" : "blocked";
  if (Platform.OS === "android" && Number(Platform.Version) >= 26) {
    const channel = await N.getNotificationChannelAsync(channelId);
    if (channel?.importance === N.AndroidImportance.NONE) return "channel";
  }
  return "allowed";
}
function messageSeed() {
  const key = "workleft.reminderCopy.seed";
  try {
    const saved = Storage.getItemSync(key);
    if (saved !== null && /^\d+$/.test(saved)) return Number(saved);
    const seed = Math.floor(Math.random() * 4294967296);
    Storage.setItemSync(key, String(seed));
    return seed;
  } catch {
    // A cosmetic preference must never prevent scheduling.
    return 0;
  }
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
    const seed = diff.add.length ? messageSeed() : 0;
    for (const item of diff.add) {
      if (seq !== revision) return null;
      if (item.at <= Date.now()) continue;
      await N.scheduleNotificationAsync({
        identifier: item.id,
        content: {
          ...reminderCopy(item.day, item.kind, seed),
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
