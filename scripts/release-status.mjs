import { existsSync, readFileSync } from "node:fs";
const url = name => new URL("../" + name, import.meta.url);
const read = name => readFileSync(url(name), "utf8").replace(/^\uFEFF/, "");
const json = name => JSON.parse(read(name));
const app = json("app.json").expo;
const build = json("eas.json").build;
const op = json(existsSync(url("release/operator.local.json"))
  ? "release/operator.local.json" : "release/operator.example.json");
const text = value => typeof value === "string" && !!value.trim();
function publicUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password &&
      !["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
  } catch { return false; }
}
const checks = [
  ["Android와 iOS 식별자 일치", !!app.android.package && app.android.package === app.ios.bundleIdentifier],
  ["소스 버전 일치", app.version === json("package.json").version && app.version === json("package-lock.json").version],
  ["Android 배포용 AAB 설정", build.production?.android?.buildType === "app-bundle"],
  ["공개 개발자명", text(op.developerName)],
  ["지원 이메일 형식", /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(op.supportEmail || "")],
  ["개인정보 담당자", text(op.privacyContact)],
  ["지원 URL 형식", publicUrl(op.supportUrl)],
  ["방침 URL 형식", publicUrl(op.privacyUrl)],
  ["출시 국가", Array.isArray(op.releaseCountries) && op.releaseCountries.some(text)],
  ["대상 연령", text(op.targetAudience)],
  [op.googlePlayAccount === "unregistered" ? "Google Play 개발자 계정 등록 필요 (미등록)" : "Play 개발자 계정 유형 입력", ["personal","organization"].includes(op.googlePlayAccount)],
  ["Play 패키지 등록 확인 기록", op.playPackageConfirmed === true],
  ["Apple 번들 등록 확인 기록", op.appleBundleConfirmed === true],
  ["Expo 프로젝트 ID 기재", text(app.extra?.eas?.projectId)],
  ["지원 페이지 초안 표시 정리", !/등록 예정|초안/.test(read("release/support-ko.html"))],
  ["개인정보처리방침 빈칸 정리", !/초안|\[[^\]]+\]/.test(read("release/privacy-draft.html"))],
];
console.log("# " + app.name + " 출시 준비 현황\n");
console.log("앱 " + app.version + " · Android " + app.android.versionCode + " · iOS " + app.ios.buildNumber);
console.log("\nAndroid 패키지 " + app.android.package + " · iOS 번들 " + app.ios.bundleIdentifier);
console.log("\n## 로컬 설정\n");
for (const [label, ok] of checks) console.log("- [" + (ok ? "x" : " ") + "] " + label);
console.log("\n## 다음 순서\n");
console.log("1. Play Console에서 계정과 패키지 등록 여부를 확인하고 적용되는 테스트 요건을 확인합니다.");
console.log("2. 운영자 정보를 확정한 뒤 지원 페이지와 개인정보처리방침을 완성하고 공개 주소를 앱에 연결합니다.");
console.log("3. 배포 서명으로 만든 AAB에서 광고 SDK 동작, 알림, 백업 복원 및 실제 기기 성능을 점검합니다.");
console.log("\n이 목록은 로컬 파일과 직접 기록한 값만 확인합니다. 계정 소유권, URL 접속 가능 여부, 심사 통과 여부는 확인하지 않습니다.");
