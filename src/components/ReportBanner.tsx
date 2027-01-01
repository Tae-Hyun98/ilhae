import { reserveBanner } from "../domain/adPolicy";
import { useEffect, useState } from "react";
import { Text, View, StyleSheet } from "react-native";
import Constants from "expo-constants";

type Ads = typeof import("react-native-google-mobile-ads");
const preview = Constants.executionEnvironment === "storeClient";
let ready: Promise<Ads> | undefined;
function initialize() {
  if (!ready) {
    ready = import("react-native-google-mobile-ads")
      .then(async (sdk) => {
        await sdk.default().initialize();
        return sdk;
      })
      .catch((e) => {
        ready = undefined;
        throw e;
      });
  }
  return ready;
}
const options = { requestNonPersonalizedAdsOnly: true };
export function ReportBanner({ test, unitId }: { test: boolean; unitId?: string }) {
  const [ads, setAds] = useState<Ads | null>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    if (preview) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const delay = setTimeout(async () => {
      if (!test && (!unitId || !reserveBanner(Date.now(), false))) return;
      timer = setTimeout(() => { active = false; fail(true); }, 12000);
      try {
        const sdk = await initialize();
        if (!active) return;
        clearTimeout(timer);
        setAds(sdk);
      } catch {
        clearTimeout(timer);
        if (active) fail(true);
      }
    }, 400);
    return () => { active = false; clearTimeout(delay); clearTimeout(timer); };
  }, [test, unitId]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!ads || loaded || failed) return;
    const timeout = setTimeout(() => fail(true), 12000);
    return () => clearTimeout(timeout);
  }, [ads, loaded, failed]);
  if (failed || (!ads && !preview) || (preview && !test)) return null;
  return (
    <View style={styles.box}>
      <Text style={styles.label}>{test ? "테스트 광고" : "광고"}</Text>
      {preview ? (
        <View style={styles.placeholder}>
          <Text>배너 위치 미리보기 · 320 × 50</Text>
        </View>
      ) : ads && (test || unitId) ? (
        <ads.BannerAd
          size={ads.BannerAdSize.BANNER}
          unitId={test ? ads.TestIds.BANNER : unitId!}
          requestOptions={options}
          onAdLoaded={() => setLoaded(true)}
          onAdFailedToLoad={() => fail(true)}
        />
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    marginHorizontal: -20,
    marginTop: 24,
    paddingVertical: 16,
    gap: 8,
    borderTopColor: "#e3ebe7",
    borderTopWidth: 1,
  },
  label: { fontSize: 12, color: "#53645e" },
  placeholder: {
    width: 320,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eef3f2",
  },
});
