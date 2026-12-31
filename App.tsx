import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { load } from "./src/data/storage";
import { Main } from "./src/shell/Main";
void SplashScreen.preventAutoHideAsync().catch(() => {});
export default function App() {
  const [fonts, err] = useFonts({
    P500: require("./assets/P500.ttf"),
    P700: require("./assets/P700.ttf"),
    P800: require("./assets/P800.ttf"),
  });
  const [loaded] = useState(() => {
    try {
      return load();
    } catch {
      return null;
    }
  });
  useEffect(() => {
    if (fonts || err || !loaded) void SplashScreen.hideAsync().catch(() => {});
  }, [fonts, err, loaded]);
  if (err || !loaded)
    return (
      <View style={{ margin: 50 }}>
        <Text>글꼴 또는 기록을 열 수 없어요. 앱을 다시 실행해 주세요.</Text>
      </View>
    );
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {fonts && <Main start={loaded} />}
    </SafeAreaProvider>
  );
}
