import test from "node:test";
import assert from "node:assert/strict";
import { createAdBudget } from "../src/domain/adPolicy.ts";
import configure from "../app.config.js";

test("weekly and monthly share a session cap and cooldown", () => {
  const reserve = createAdBudget();
  assert.equal(reserve(0, true), false);
  assert.equal(reserve(0, false), true);
  assert.equal(reserve(599999, false), false);
  assert.equal(reserve(600000, false), true);
  assert.equal(reserve(1200000, false), true);
  assert.equal(reserve(1800000, false), false);
});

test("live builds reject sample IDs and mismatched publishers", () => {
  const original = process.env;
  try {
    const config = { plugins: [["react-native-google-mobile-ads", {}]] };
    process.env = { WORKLEFT_ADS: "live", EAS_BUILD_PROFILE: "production" };
    assert.equal(configure({config}), config);
    process.env.EAS_BUILD_PROFILE = "monetized";
    assert.throws(() => configure({config}));
    process.env.ADMOB_ANDROID_APP_ID = "ca-app-pub-3940256099942544~3347511713";
    process.env.ADMOB_ANDROID_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";
    assert.throws(() => configure({config}));
    process.env.ADMOB_ANDROID_APP_ID = "ca-app-pub-1111111111111111~1111111111";
    assert.throws(() => configure({config}));
    process.env.ADMOB_ANDROID_BANNER_ID = "ca-app-pub-1111111111111111/2222222222";
    assert.equal(configure({config}).extra.reportBanners.android, process.env.ADMOB_ANDROID_BANNER_ID);
  } finally {
    process.env = original;
  }
});
