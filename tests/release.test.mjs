import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const bytes = path => readFileSync(new URL("../" + path, import.meta.url));
const read = path => bytes(path).toString("utf8");
const config = JSON.parse(read("app.json")).expo;

test("스토어용 앱 버전과 플랫폼 식별자 일치", () => {
  assert.equal(config.version, JSON.parse(read("package.json")).version);
  assert.equal(config.version, JSON.parse(read("package-lock.json")).version);
  assert.equal(config.ios.bundleIdentifier, config.android.package);
  assert.equal(config.android.versionCode, Number(config.ios.buildNumber));
  assert.equal(JSON.parse(read("eas.json")).build.production.android.buildType, "app-bundle");
});
test("앱 아이콘과 시작 화면 및 Play 이미지 크기와 투명도", () => {
  const splash = config.plugins.find(p => p[0] === "expo-splash-screen")[1];
  assert.equal(splash.backgroundColor, config.android.adaptiveIcon.backgroundColor);
  for (const [file, w, h, alpha] of [
    [config.icon, 1024, 1024, false],
    [config.android.adaptiveIcon.foregroundImage, 1024, 1024, true],
    [splash.image, 1024, 1024, false],
    ["release/play-icon.png", 512, 512, false],
    ["release/play-feature.png", 1024, 500, false],
  ]) {
    const data = bytes(file);
    assert.equal(data.toString("ascii", 1, 4), "PNG");
    assert.equal(data.readUInt32BE(16), w);
    assert.equal(data.readUInt32BE(20), h);
    assert.equal(data[25], alpha ? 6 : 2);
  }
});
test("기본 배포에는 광고 테스트 경로 차단 및 개인정보 안내 제공", () => {
  assert.equal(JSON.parse(read("eas.json")).build.production.env.EXPO_PUBLIC_TEST_ADS, "0");
  const logic = read("src/application/useWorkday.ts");
  assert.ok(logic.includes('__DEV__ && process.env.EXPO_PUBLIC_TEST_ADS === "1"'));
  assert.ok(logic.includes("testAds: allowTestAds && testAds"));
  for (const screen of ["SetupScreen", "SettingsScreen"])
    assert.match(read("src/screens/" + screen + ".tsx"), /<PrivacyGuide /);
});

test("광고 식별자, 기여 분석과 관심 주제 권한 차단", () => {
  for (const suffix of ["AD_ID", "ATTRIBUTION", "TOPICS"]) {
    assert.ok(config.android.blockedPermissions.includes("android.permission.ACCESS_ADSERVICES_" + suffix));
  }
});
