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
export function ReportBanner() {
  const [ads, setAds] = useState<Ads | null>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    if (preview) return;
    let live = true;
    initialize().then(
      (sdk) => {
        if (live) setAds(sdk);
      },
      () => {
        if (live) fail(true);
      },
    );
    return () => {
      live = false;
    };
  }, []);
  if (failed) return null;
  return (
    <View style={styles.box}>
      <Text style={styles.label}>테스트 광고</Text>
      {preview ? (
        <View style={styles.placeholder}>
          <Text>배너 위치 미리보기 · 320 × 50</Text>
        </View>
      ) : ads ? (
        <ads.BannerAd
          size={ads.BannerAdSize.BANNER}
          unitId={ads.TestIds.BANNER}
          requestOptions={options}
          onAdFailedToLoad={() => fail(true)}
        />
      ) : (
        <View style={{ height: 50 }} />
      )}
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
