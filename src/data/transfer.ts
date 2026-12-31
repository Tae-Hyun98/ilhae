import { validate } from "./sqliteStore.ts";
import {
  type State,
  type Log,
  original,
  modeFor,
  modes,
  calculate,
  paidMinutes,
  standard,
  clock,
} from "../domain/model.ts";
import { labor } from "../domain/insights.ts";
export const limit = 20 * 1024 * 1024;
export const kinds = {
  backup: "전체 백업 (JSON)",
  daily: "결산 내역 (CSV)",
  costs: "지출 내역 (CSV)",
};
export type Kind = keyof typeof kinds;
function guard(ok: unknown): asserts ok {
  if (!ok) throw Error("백업 내용이 올바르지 않습니다.");
}
function checkValues(x: State | Log, costs: number[]) {
  const labels = x.labels ?? original;
  guard(x.salary <= 999999999 && costs.every((n) => n <= 999999));
  guard(
    labels[3] === "기타" &&
      labels.every(
        (n, i) =>
          typeof n === "string" &&
          n.length <= 10 &&
          (n !== "" || (i < 3 && costs[i] === 0)),
      ),
  );
  const names = labels.filter(Boolean);
  guard(new Set(names).size === names.length);
  for (const shift of [x.shift, "regular" in x ? x.regular : undefined]) {
    if (shift) guard(shift.end - shift.start < 1440);
  }
}
function verify(s: State) {
  validate(s);
  checkValues(s, s.base);
  guard(s.shift === undefined || s.shift.start < 1440);
  for (const l of Object.values(s.logs)) {
    checkValues(l, l.costs);
    guard(
      l.transport >= 0 &&
        l.transport <= 999999 &&
        (l.extra === undefined || (l.extra >= 0 && l.extra <= 720)),
    );
    guard(l.mode !== "off" && l.mode !== "leave");
    guard(
      !l.oneTime ||
        l.oneTime.every((n) => (l.labels ?? original).indexOf(n) >= 4),
    );
  }
}
export function parseBackup(raw: string): { created: string; state: State } {
  try {
    guard(raw.length <= limit);
    const obj = JSON.parse(raw.replace(/^\uFEFF/, ""));
    guard(
      obj.format === "workleft" &&
        obj.version === 1 &&
        typeof obj.created === "string" &&
        new Date(obj.created).toISOString() === obj.created,
    );
    verify(obj.state);
    return { created: obj.created, state: obj.state };
  } catch {
    throw Error(
      "지원하지 않거나 손상된 파일이에요. 일해서뭐남지 JSON 백업을 선택하세요.",
    );
  }
}
function cell(value: string | number) {
  if (typeof value === "number") return String(value);
  const safe = /^[\s\uFEFF]*[=+@\-]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}
export function exportFile(s: State, kind: Kind, now = new Date()) {
  const stamp = now.toISOString();
  const prefix = "WorkLeft-" + kind + "-" + stamp.replace(/[:.]/g, "-");
  if (kind === "backup") {
    verify(s);
    const body = JSON.stringify({
      format: "workleft",
      version: 1,
      created: stamp,
      state: s,
    });
    if (new TextEncoder().encode(body).length > limit)
      throw Error("백업이 20MB를 초과합니다.");
    return { name: prefix + ".json", body, mime: "application/json" };
  }
  const daily = kind === "daily";
  const lines = [
    daily
      ? [
          "출근일",
          "근무형태",
          "출근",
          "퇴근",
          "근무시간(분)",
          "급여(원)",
          "출근비(원)",
          "남은 돈(원)",
        ]
      : [
          "출근일",
          "결산 상태",
          "근무형태",
          "항목",
          "금액(원)",
          "환산 근무시간(분)",
        ],
  ].map((a) => a.map(cell).join(","));
  function row(...values: (string | number)[]) {
    lines.push(values.map(cell).join(","));
  }
  for (const day of Object.keys(s.logs).sort()) {
    const l = s.logs[day],
      mode = modeFor(s, day);
    if (mode === "leave" || mode === "off") continue;
    if (daily) {
      if (!l.done) continue;
      const t = l.shift ?? standard,
        v = calculate(l, t.end * 60);
      row(
        day,
        modes[mode],
        clock(t.start * 60),
        clock(t.end * 60),
        paidMinutes(t),
        v.gross,
        v.cost,
        v.end,
      );
    } else
      l.costs.forEach((n, i) => {
        if (n > 0)
          row(
            day,
            l.done ? "결산" : "미결산",
            modes[mode],
            (l.labels ?? original)[i],
            n,
            Math.ceil(labor(l, n)),
          );
      });
  }
  if (lines.length === 1)
    throw Error(daily ? "결산한 날짜가 없어요." : "저장된 지출이 없어요.");
  return {
    name: prefix + ".csv",
    mime: "text/csv",
    body: "\uFEFF" + lines.join("\r\n") + "\r\n",
  };
}
export type Output = ReturnType<typeof exportFile>;
