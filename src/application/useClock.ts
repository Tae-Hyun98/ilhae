import { useEffect, useState } from "react";
import { AppState } from "react-native";
export function useClock() {
  const [now, tick] = useState(new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const resume = (status: string) => {
      clearInterval(timer);
      if (status === "active") {
        tick(new Date());
        timer = setInterval(() => tick(new Date()), 1000);
      }
    };
    resume("active");
    const sub = AppState.addEventListener("change", resume);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return now;
}
