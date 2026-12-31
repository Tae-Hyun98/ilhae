import { limit, type Output } from "./transfer";
export async function sendFile(out: Output) {
  const url = URL.createObjectURL(
    new Blob([out.body], { type: out.mime + ";charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = out.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return "다운로드 목록에서 파일을 확인하세요.";
}
export function pickBackup(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.oncancel = () => resolve(null);
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      if (file.size > limit || !file.name.toLowerCase().endsWith(".json"))
        return reject(Error("20MB 이하의 JSON 백업 파일을 선택하세요."));
      file.text().then(resolve, reject);
    };
    input.click();
  });
}
