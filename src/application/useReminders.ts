import { useEffect, useState, useRef } from "react";
import { AppState } from "react-native";
import { key, type State } from "../domain/model";
import { disabled, initialAlerts, planReminders, type Kind, type Minutes } from "../domain/reminders";
import {
  available,
  initialPermission,
  hasPrefs,
  clearPrefs,
  permitted,
  readPrefs,
  refresh,
  subscribe,
  writePrefs,
} from "../data/reminders";
export function useReminders(
  s: State,
  now: Date,
  open: (day: string, kind: Kind) => void,
) {
  const [prefs, set] = useState(readPrefs);
  const [status, report] = useState("");
  const [busy, wait] = useState(false);
  const [permission, setPermission] = useState<"checking" | "allowed" | "requestable" | "channel" | "blocked" | "error">("checking");
  const [revision, bump] = useState(0);
  const retry = () => bump((n) => n + 1);
  const ref = useRef(open);
  ref.current = open;
  const today = key(now);
  useEffect(() => {
    if (!available) return;
    const unsubscribe = subscribe((day, kind) => ref.current(day, kind));
    const app = AppState.addEventListener("change", (v) => {
      if (v === "active") retry();
    });
    return () => {
      unsubscribe();
      app.remove();
    };
  }, []);
  useEffect(() => {
    if (!available) return;
    if (s.onboarding && prefs !== disabled) {
      try {
        if (hasPrefs()) clearPrefs();
      } catch {
        report("error");
      }
      set(disabled);
    }
    let live = true;
    refresh(
      planReminders(s, prefs, new Date()),
      !s.onboarding && (prefs.start || prefs.end),
    )
      .then((result) => {
        if (live && result) report(result === "ok" ? "" : result);
      })
      .catch(() => {
        if (live) report("error");
      });
    return () => {
      live = false;
    };
  }, [s, prefs, today, revision]);
  const locked = useRef(false);
  useEffect(() => {
    if (!available || s.onboarding || busy) return;
    let active = true;
    setPermission("checking");
    initialPermission().then(
      (access) => {
        if (!active) return;
        setPermission(access);
        if (access !== "allowed") return;
        try {
          if (!hasPrefs()) {
            writePrefs(initialAlerts);
            set(initialAlerts);
          }
          report((previous) => previous === "blocked" ? "" : previous);
        } catch {
          setPermission("error");
        }
      },
      () => { if (active) setPermission("error"); },
    );
    return () => { active = false; };
  }, [s.onboarding, revision, busy]);
  async function requestPermission() {
    if (!available || busy || locked.current || permission !== "requestable") return;
    locked.current = true;
    wait(true);
    try {
      await permitted(true);
    } catch {
      report("error");
    } finally {
      locked.current = false;
      wait(false);
      // Recheck even when Android did not send an AppState event.
      retry();
    }
  }
  async function toggle(kind: Kind) {
    if (!available || busy || locked.current || permission === "checking") return;
    locked.current = true;
    wait(true);
    try {
      if (!prefs[kind] && !(await permitted(true))) {
        report("blocked");
        return;
      }
      // First grant can also happen through a switch after an earlier refusal.
      const next = !prefs[kind] && !hasPrefs()
        ? initialAlerts
        : { ...prefs, [kind]: !prefs[kind] };
      writePrefs(next);
      set(next);
      report("");
    } catch {
      report("error");
    } finally {
      locked.current = false;
      wait(false);
    }
  }
  function adjust(kind: Kind, value: Minutes) {
    if (!available || busy || locked.current || !prefs[kind]) return;
    const field = kind === "start" ? "before" : "after";
    const next = { ...prefs, [field]: value };
    try {
      writePrefs(next);
      set(next);
    } catch {
      report("error");
    }
  }
  const message = available && (permission === "blocked" || permission === "requestable" || permission === "channel") ? "blocked"
    : available && permission === "error" ? "error" : status;
  return { available, prefs, permission, status: message,
    busy: busy || (available && permission === "checking"), toggle, retry, adjust, requestPermission };
}
