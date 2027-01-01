import {
  disabled,
  type Preferences,
  type Reminder,
  type Kind,
} from "../domain/reminders";
export const available = false;
export const hasPrefs = () => false;
export function clearPrefs() {}
export const readPrefs = () => disabled;
export function writePrefs(_p: Preferences) {}
export async function initialPermission() { return "blocked" as const; }
export async function permitted(_ask: boolean) {
  return false;
}
export async function refresh(_plan: Reminder[], _enabled: boolean) {
  return null;
}
export function subscribe(_open: (day: string, kind: Kind) => void) {
  return () => {};
}
