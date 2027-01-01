import Constants from "expo-constants";
import { Platform } from "react-native";
import { useEffect, useRef, useState } from "react";

const unit = !__DEV__ && Constants.executionEnvironment !== "storeClient"
  ? Constants.expoConfig?.extra?.reportBanners?.[Platform.OS] : undefined;

export function useReportAds(adFree: boolean) {
  const available = !adFree && typeof unit === "string" && !!unit;
  const [enabled, enable] = useState(false);
  const [privacy, showPrivacy] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  useEffect(() => {
    if (!available) return;
    let active = true;
    // Restore access to a previously required privacy form without requesting ads.
    import("react-native-google-mobile-ads").then(async sdk => {
      const info = await sdk.AdsConsent.getConsentInfo();
      if (active && !lock.current && info.privacyOptionsRequirementStatus === "REQUIRED")
        showPrivacy(true);
    }).catch(() => {});
    return () => { active = false; };
  }, [available]);

  async function choose(options = false) {
    if (!available || lock.current) return;
    setError(false);
    if (enabled && !options) { enable(false); return; }
    lock.current = true;
    setBusy(true);
    enable(false);
    try {
      const { AdsConsent } = await import("react-native-google-mobile-ads");
      const info = options ? await AdsConsent.showPrivacyOptionsForm()
        : await AdsConsent.gatherConsent();
      showPrivacy(info.privacyOptionsRequirementStatus === "REQUIRED");
      if (!options && info.canRequestAds) enable(true);
      else if (!options) setError(true);
    } catch {
      setError(true);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { available, enabled, busy, privacy, error, choose,
    unitId: available && enabled ? unit as string : undefined };
}
