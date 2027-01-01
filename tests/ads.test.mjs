import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const config = JSON.parse(read("app.json")).expo;
const banner = read("src/components/ReportBanner.tsx");

test("테스트 빌드에는 Google 샘플 앱 ID만 허용한다", () => {
  const entries = config.plugins.filter(
    (item) => Array.isArray(item) && item[0] === "react-native-google-mobile-ads",
  );
  assert.equal(entries.length, 1);
  const [, options] = entries[0];
  assert.equal(options.androidAppId, "ca-app-pub-3940256099942544~3347511713");
  assert.equal(options.iosAppId, "ca-app-pub-3940256099942544~1458002511");
  assert.equal(options.delayAppMeasurementInit, true);
  assert.ok(config.android.blockedPermissions.includes("com.google.android.gms.permission.AD_ID"));
});

test("테스트 ID와 운영 ID를 구분하며 사용자별 타기팅 값을 지정하지 않는다", () => {
  assert.match(banner, /test \? ads\.TestIds\.BANNER : unitId!/);
  assert.match(banner, /requestNonPersonalizedAdsOnly:\s*true/);
  assert.doesNotMatch(banner, /ca-app-pub-|customTargeting|publisherProvidedId|keywords:|useWorkday|storage|salary/);
});

test("웹은 광고 SDK 없는 위치 미리보기만 제공한다", () => {
  const web = read("src/components/ReportBanner.web.tsx");
  assert.match(web, /배너 위치 미리보기/);
  assert.doesNotMatch(web, /react-native-google-mobile-ads|https?:|fetch\(/);
});
