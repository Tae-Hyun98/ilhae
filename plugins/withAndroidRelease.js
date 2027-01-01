const { withGradleProperties } = require("expo/config-plugins");

// Keep AndroidX Room-generated classes used at startup in the QA release.
module.exports = config => withGradleProperties(config, config => {
  const keys = ["android.enableMinifyInReleaseBuilds", "android.enableShrinkResourcesInReleaseBuilds", "expo.useLegacyPackaging"];
  config.modResults = config.modResults.filter(item => !keys.includes(item.key));
  for (const key of keys) config.modResults.push({ type: "property", key, value: key === "expo.useLegacyPackaging" ? "true" : "false" });
  return config;
});
