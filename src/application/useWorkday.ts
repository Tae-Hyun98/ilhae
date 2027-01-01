import { useReportAds } from "./useReportAds";
import { useFeedback } from "./useFeedback";
import { createWriteGate } from "../domain/interaction";
import { useReminders } from "./useReminders";
import { groupAmount } from "../domain/amount";
import { currentDay, relativeSeconds, standard } from "../domain/model";
import { useEffect, useState } from "react";
import { useWindowDimensions, BackHandler } from "react-native";
import {
  key,
  isWorkday,
  calculate,
  logFor,
  type State,
  type Log,
  changeBase,
  addExpense,
  editExpense,
  original,
} from "../domain/model";
import { withBudget } from "../domain/budget";
import { saveMessage } from "../data/storageError";
import { save } from "../data/storage";
import { useClock } from "./useClock";
export function useWorkday(start: State) {
  const [undo, remember] = useState<{
    day: string;
    before: State;
    after: State;
  } | null>(null);
  const adFree = false; // Replace with verified entitlement when purchases ship.
  const reportAds = useReportAds(adFree);
  const allowTestAds = __DEV__ && process.env.EXPO_PUBLIC_TEST_ADS === "1";
  const [testAds, setTestAds] = useState(false);
  const [setup, setSetup] = useState(false);
  const [planning, plan] = useState(false);
  const now = useClock();
  const [s, set] = useState(start),
    [chosen, choose] = useState(""),
    [preview, seek] = useState<number | null>(null);
  const [tab, go] = useState(0),
    [calendar, cal] = useState(""),
    [month, show] = useState(""),
    [draft, setDraft] = useState(s.schedule);
  const [label, setLabel] = useState("");
  const defaults = s.labels ?? original;
  const [modal, open] = useState(""),
    [input, edit] = useState(""),
    [error, warn] = useState("");
  const { width } = useWindowDimensions(),
    w = Math.min(width, 450),
    scale = w / 390;
  const today = key(now),
    day = chosen || currentDay(s, now),
    work = (d: string) => isWorkday(s, d),
    on = work(day),
    log = logFor(s, day);
  const real = relativeSeconds(day, now);
  const shift = log.shift ?? standard,
    lo = Math.max(0, shift.start - 60),
    hi = shift.end;
  const sec = preview === null ? real : preview * 60,
    v = calculate(log, sec),
    canClose = real >= hi * 60;
  const min = Math.max(lo, Math.min(hi, Math.floor(sec / 60))),
    pct = (min - lo) / (hi - lo);
  const cash = (n: number) => groupAmount(String(n)) + "원";
  const { notice, notify, back, clear } = useFeedback();
  const [writes] = useState(createWriteGate);
  const version = writes.version();
  const commit = (next: State, message = "설정을 저장했어요", restore = false) => {
    try {
      if (!writes.run(version, () => save(next, restore))) return false;
      set(next);
      warn("");
      notify(message);
      return true;
    } catch (error) {
      warn(saveMessage(error));
      notify("저장하지 못했어요", "error");
      return false;
    }
  };
  const update = (patch: Partial<Log>) =>
    commit(
      { ...s, logs: { ...s.logs, [day]: { ...log, ...patch } } },
      patch.done ? "하루 결산을 저장했어요" : modal === "cAdd" ? "비용을 추가했어요" : "비용을 수정했어요",
    );
  function panel(id: string, x = "") {
    if (id) clear();
    warn("");
    edit(x);
    open(id);
  }
  function navigate(n: number) {
    seek(null);
    cal("");
    go(n);
    warn("");
  }
  function jump(d: string) {
    choose(d === today && currentDay(s, now) === today ? "" : d);
    navigate(0);
    seek(null);
  }
  const reminders = useReminders(s, now, (date, kind) => {
    if (s.onboarding) return;
    plan(false);
    setSetup(false);
    panel("");
    jump(date);
    const record = logFor(s, date);
    if (
      kind === "end" &&
      work(date) &&
      !record.done &&
      relativeSeconds(date, new Date()) >= (record.shift ?? standard).end * 60
    )
      panel("close");
  });
  function dates(mode: string) {
    show(day.slice(0, 7));
    cal(mode);
    setDraft(s.schedule);
  }
  useEffect(() => {
    if (planning || setup || calendar || tab || modal || preview !== null || chosen) {
      if (notice?.kind === "exit") clear();
    }
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (modal) {
        panel("");
        return true;
      }
      if (planning) {
        plan(false);
        return true;
      }
      if (setup) {
        setSetup(false);
        return true;
      }
      if (calendar) {
        cal("");
        return true;
      }
      if (tab) {
        go(tab === 5 && !s.onboarding ? 3 : tab === 4 ? 2 : 0);
        return true;
      }
      if (preview !== null) {
        seek(null);
        return true;
      }
      if (chosen) {
        choose("");
        return true;
      }
      return back();
    });
    return () => sub.remove();
  }, [planning, setup, calendar, tab, preview, s.onboarding, modal, chosen, back, clear, notice?.kind]);
  function cost(i: number) {
    setLabel("");
    panel(i === -1 ? "cAdd" : "c" + i, i === -1 ? "" : String(log.costs[i]));
  }
  function editNumber() {
    const x = Number(input),
      j = Number(modal.slice(1));
    if (!/^\d+$/.test(input) || !Number.isSafeInteger(x))
      return warn("정수로 입력해 주세요.");
    if (modal === "salary" || modal === "days") {
      if (x < 1 || x > (modal === "salary" ? 999999999 : 31))
        return warn(
          modal === "salary"
            ? "1~999,999,999원 범위로 입력해 주세요."
            : "1~31일 범위로 입력해 주세요.",
        );
      if (commit({ ...s, [modal]: x })) panel("");
      return;
    }
    if (x > 999999) return warn("999,999원 이하로 입력해 주세요.");
    if (modal === "newBase") {
      try {
        if (commit(changeBase(s, label, x), "기본 출근비를 추가했어요")) panel("");
      } catch (e) {
        warn((e as Error).message);
      }
      return;
    }
    if (modal.startsWith("b")) {
      let base = s.base.slice();
      base[j] = x;
      if (commit({ ...s, base }, "기본 출근비를 수정했어요")) panel("");
      return;
    }
    try {
      const next =
        modal === "cAdd" ? addExpense(log, label, x) : editExpense(log, j, x);
      if (update(next)) panel("");
    } catch (e) {
      warn((e as Error).message);
    }
  }
  return {
    notice,
    clear,
    notify,
    saveBudget: (period: string, amount: number | null) => {
      warn("");
      return commit(withBudget(s, period, amount), amount === null ? "예산을 삭제했어요" : "예산을 저장했어요");
    },
    purchase: (next: Log) => {
      const after = { ...s, logs: { ...s.logs, [day]: next } };
      if (commit(after, "구매 비용을 기록했어요")) {
        remember({ day, before: s, after });
        navigate(0);
      }
    },
    undoPurchase:
      undo?.day === day && undo.after === s
        ? () => {
            if (commit(undo.before, "구매 기록을 취소했어요")) remember(null);
          }
        : null,
    restoreBackup: (state: State) => {
      if (!commit(state, "백업을 복원했어요", true)) return false;
      remember(null);
      choose("");
      seek(null);
      setDraft(state.schedule);
      setLabel("");
      warn("");
      if (state.onboarding) navigate(0);
      return true;
    },
    reminders,
    reportAds,
    adFree,
    allowTestAds,
    testAds: allowTestAds && testAds,
    setTestAds,
    savePlan: (next: State) => {
      if (!commit(next, "근무 형태를 저장했어요")) return false;
      if (currentDay(next, now) !== day) choose(day);
      return true;
    },
    setup,
    setSetup,
    shift,
    lo,
    hi,
    s,
    preview,
    w,
    scale,
    day,
    on,
    sec,
    v,
    canClose,
    min,
    cash,
    commit,
    panel,
    dates,
    cost,
    seek,
    pct,
    log,
    calendar,
    cal,
    month,
    show,
    draft,
    setDraft,
    label,
    edit,
    today,
    goToday: () => {
      choose("");
      navigate(0);
    },
    navigate,
    jump,
    work,
    setLabel,
    defaults,
    planning,
    plan,
    go,
    modal,
    input,
    error,
    warn,
    update,
    editNumber,
    tab,
  };
}
export type Workday = ReturnType<typeof useWorkday>;
