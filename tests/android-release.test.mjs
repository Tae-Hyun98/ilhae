import test from "node:test";
import assert from "node:assert/strict";
import withAndroidRelease from "../plugins/withAndroidRelease.js";

test("Android QA release keeps startup classes and extracts native libraries", async () => {
  const apply = withAndroidRelease({}).mods.android.gradleProperties;
  const expected = {
    "android.enableMinifyInReleaseBuilds": "false",
    "android.enableShrinkResourcesInReleaseBuilds": "false",
    "expo.useLegacyPackaging": "true",
  };
  const other = {type:"property", key:"android.useAndroidX", value:"true"};
  let modResults = [other, ...Object.keys(expected).map(key => ({type:"property", key, value:"old"}))];
  for (let n = 0; n < 2; n++) {
    ({modResults} = await apply({
      modResults, mods:{}, modRequest:{platform:"android", modName:"gradleProperties", introspect:false},
    }));
    assert.deepEqual(modResults, [other, ...Object.entries(expected).map(([key,value]) => ({type:"property",key,value}))]);
  }
});
