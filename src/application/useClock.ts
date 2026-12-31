import { useEffect, useState } from "react";
import { AppState } from "react-native";

const MINUTE = 60_000;
const minuteStart = (time: number) => new Date(time - (time % MINUTE));

export function useClock() {
  const [now, tick] = useState(() => minuteStart(Date.now()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    function schedule() {
      const time = Date.now();
      const minute = minuteStart(time);
      tick((prev) => (prev.getTime() === minute.getTime() ? prev : minute));
      timer = setTimeout(schedule, MINUTE - (time % MINUTE));
    }
    function resume(status: string) {
      clearTimeout(timer);
      if (status === "active") schedule();
    }
    resume(AppState.currentState ?? "active");
    const sub = AppState.addEventListener("change", resume);
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return now;
}
