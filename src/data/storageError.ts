export class StorageConflict extends Error {}

export function saveMessage(error: unknown) {
  if (error instanceof StorageConflict)
    return "기록이 변경됐어요. 덮어쓰지 않도록 앱을 다시 열어 주세요.";
  const detail = error instanceof Error ? error.name + " " + error.message : "";
  if (/QuotaExceeded|SQLITE_FULL|disk is full|ENOSPC/i.test(detail))
    return "저장 공간이 부족해요. 공간을 확보한 뒤 다시 저장해 주세요.";
  if (/SQLITE_BUSY|SQLITE_LOCKED|database is locked/i.test(detail))
    return "기록을 사용 중이에요. 잠시 후 다시 저장해 주세요.";
  return "저장하지 못했어요. 입력을 확인하고 다시 시도해 주세요.";
}
