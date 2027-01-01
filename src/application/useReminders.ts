import { useEffect, useState, useRef } from "react";
import { AppState } from "react-native";
import { key, type State } from "../domain/model";
import { disabled, planReminders, type Kind, type Minutes } from "../domain/reminders";
import {
  available,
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
    if (s.onboarding && (prefs.start || prefs.end)) {
      try {
        writePrefs(disabled);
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
  async function toggle(kind: Kind) {
    if (!available || busy || locked.current) return;
    locked.current = true;
    wait(true);
    try {
      if (!prefs[kind] && !(await permitted(true))) {
        report("blocked");
        return;
      }
      const next = { ...prefs, [kind]: !prefs[kind] };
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
  return { available, prefs, status, busy, toggle, retry, adjust };
}
