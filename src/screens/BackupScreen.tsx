import { useRef, useState } from "react";
import { View } from "react-native";
import { themes } from "../ui/shared";
import type { Workday } from "../application/useWorkday";
import { exportFile, kinds, parseBackup, type Kind } from "../data/transfer";
import { sendFile, pickBackup } from "../data/files";
import type { State } from "../domain/model";

function summary(s: State) {
  const keys = Object.keys(s.logs).sort();
  return (
    "기록 " +
    keys.length +
    "일 · 기본 비용 " +
    (s.labels ?? ["교통비", "커피", "점심", "기타"]).filter(
      (n, i) => n && i !== 3,
    ).length +
    "개" +
    "\n월 예산 " + Object.keys(s.budgets ?? {}).length + "개월" +
    (keys.length ? "\n" + keys[0] + " ~ " + keys[keys.length - 1] : "")
  );
}
export function BackupScreen({ vm }: { vm: Workday }) {
  const { s, navigate } = vm;
  const { css, txt, button, green, muted } = themes[s.theme ?? "mint"];
  const [preview, setPreview] = useState<ReturnType<typeof parseBackup> | null>(
    null,
  );
  const [message, say] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, ask] = useState(false);
  const locked = useRef(false);
  const confirmAfter = useRef(0);
  const lastExport = useRef<{ kind: Kind; at: number } | null>(null);
  async function run(kind: Kind | "restore") {
    if (busy || locked.current) return;
    if (kind !== "restore") {
      const last = lastExport.current;
      if (last?.kind === kind && Date.now() - last.at < 500) return;
      lastExport.current = { kind, at: Date.now() };
    }
    locked.current = true;
    setBusy(true);
    say("");
    ask(false);
    try {
      if (kind === "restore") {
        setPreview(null);
        const raw = await pickBackup();
        if (raw !== null) setPreview(parseBackup(raw));
      } else {
        say(await sendFile(exportFile(s, kind)));
        vm.notify(kind === "backup" ? "백업 파일을 만들었어요" : "CSV 파일을 만들었어요");
      }
    } catch (e) {
      lastExport.current = null;
      say(
        e instanceof Error && /[가-힣]/.test(e.message)
          ? e.message
          : "파일을 처리하지 못했어요. 파일과 저장 공간을 확인하세요.",
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return (
    <View style={css.panel}>
      <View style={css.row}>
        {txt("백업 및 내보내기", 23, 800)}
        {button("닫기", () => navigate(s.onboarding ? 0 : 3))}
      </View>
      {txt(
        "급여와 지출이 담긴 파일은 암호화되지 않아요. 본인만 접근할 수 있는 곳에 저장하세요.",
        15,
        500,
        muted,
      )}
      {busy && txt("파일 처리 중…", 16, 700, green)}
      {!!message && txt(message, 15, 700, green)}
      {preview ? (
        <View style={[css.tinted, { gap: 14 }]}>
          {txt("복원할 기록 확인", 20, 800)}
          {txt("현재 기기", 15, 700, green)}
          {txt(summary(s))}
          {txt(
            "백업 · " + new Date(preview.created).toLocaleString("ko-KR"),
            15,
            700,
            green,
          )}
          {txt(summary(preview.state))}
          {txt(
            "현재 급여, 설정, 일정, 월 예산과 모든 지출·결산이 백업 내용으로 교체됩니다. 기존 기록과 합쳐지지 않아요.",
            15,
            700,
            "#a12b20",
          )}
          {!busy && (
            <>
              {!s.onboarding &&
                button("현재 데이터 먼저 백업", () => run("backup"))}
              {confirm
                ? button(
                    "기존 데이터 교체 확정",
                    () => {
                      if (Date.now() < confirmAfter.current) return;
                      if (vm.restoreBackup(preview.state)) {
                        setPreview(null);
                        ask(false);
                        say("복원이 완료됐어요.");
                      } else say("복원하지 못했어요. 기존 기록은 유지됩니다.");
                    },
                    true,
                  )
                : button("이 백업으로 복원", () => { confirmAfter.current = Date.now() + 450; ask(true); }, true)}
              {button("취소", () => {
                setPreview(null);
                ask(false);
                say("");
              })}
            </>
          )}
        </View>
      ) : (
        !busy && (
          <>
            {!s.onboarding && (
              <>
                <View style={[css.tinted, { gap: 6 }]}>
                  {txt("현재 기기", 15, 700, green)}
                  {txt(summary(s))}
                </View>
                {button(kinds.backup, () => run("backup"), true)}
              </>
            )}
            {button("JSON 백업 불러오기", () => run("restore"), !!s.onboarding)}
            {txt(
              "복원은 이 앱에서 만든 20MB 이하의 JSON 파일만 지원해요.",
              14,
              500,
              muted,
            )}
            {!s.onboarding && (
              <>
                {txt("CSV 내보내기", 20, 800)}
                {txt(
                  "결산은 완료한 근무일만, 지출은 미결산을 포함한 저장된 근무일의 항목별 합계를 내보내요. 휴무·연차는 제외해요.",
                  15,
                  500,
                  muted,
                )}
                {button(kinds.daily, () => run("daily"))}
                {button(kinds.costs, () => run("costs"))}
              </>
            )}
          </>
        )
      )}
    </View>
  );
}
