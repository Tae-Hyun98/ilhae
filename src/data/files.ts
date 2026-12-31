import { File, Paths } from "expo-file-system";
import * as Picker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { limit, type Output } from "./transfer";

export async function sendFile(out: Output) {
  if (!(await Sharing.isAvailableAsync()))
    throw Error("이 기기에서는 공유를 사용할 수 없어요.");
  const file = new File(Paths.cache, out.name);
  file.create();
  file.write(out.body);
  await Sharing.shareAsync(file.uri, {
    mimeType: out.mime,
    UTI:
      out.mime === "application/json"
        ? "public.json"
        : "public.comma-separated-values-text",
    dialogTitle: "파일 저장 또는 공유",
  });
  return "공유 창에서 선택한 위치에 파일이 저장됐는지 확인하세요.";
}
export async function pickBackup() {
  const result = await Picker.getDocumentAsync({
    type: "*/*",
    multiple: false,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const file = new File(asset.uri);
  try {
    if (!asset.name.toLowerCase().endsWith(".json") || file.size > limit)
      throw Error("20MB 이하의 JSON 백업 파일을 선택하세요.");
    return await file.text();
  } finally {
    if (file.uri.startsWith(Paths.cache.uri + "/DocumentPicker/")) {
      try {
        file.delete();
      } catch {}
    }
  }
}
