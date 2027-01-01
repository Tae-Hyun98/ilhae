// Only the dedicated store profile may replace the sample native IDs.
module.exports = ({ config }) => {
  const env = process.env;
  if (env.EAS_BUILD_PROFILE !== "monetized" || env.WORKLEFT_ADS !== "live") return config;
  const units = {};
  const ids = {};
  for (const platform of ["android", "ios"]) {
    const prefix = "ADMOB_" + platform.toUpperCase();
    const app = env[prefix + "_APP_ID"];
    const banner = env[prefix + "_BANNER_ID"];
    if (!app && !banner) continue;
    const publisher = /^ca-app-pub-([0-9]{16})~[0-9]{10}$/.exec(app || "")?.[1];
    if (!publisher || publisher === "3940256099942544" ||
        !/^ca-app-pub-[0-9]{16}\/[0-9]{10}$/.test(banner || "") ||
        !banner.startsWith("ca-app-pub-" + publisher + "/")) {
      throw Error(prefix + " requires matching production app and banner IDs");
    }
    ids[platform + "AppId"] = app;
    units[platform] = banner;
  }
  if (!Object.keys(units).length || (env.EAS_BUILD_PLATFORM && !units[env.EAS_BUILD_PLATFORM])) {
    throw Error("Missing AdMob configuration for this build");
  }
  return {
    ...config,
    plugins: config.plugins.map(entry =>
      Array.isArray(entry) && entry[0] === "react-native-google-mobile-ads"
        ? [entry[0], { ...entry[1], ...ids }] : entry),
    extra: { ...config.extra, reportBanners: units },
  };
};
