import * as SplashScreen from "expo-splash-screen";
import { Component, useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { load } from "./src/data/storage";
import { Main } from "./src/shell/Main";
import { RecoveryScreen } from "./src/screens/RecoveryScreen";

void SplashScreen.preventAutoHideAsync().catch(() => {});
function hideSplash() {
  void SplashScreen.hideAsync().catch(() => {});
}

function Startup({ retry }: { retry: () => void }) {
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
    if (fonts || err || !loaded) hideSplash();
  }, [fonts, err, loaded]);
  if (!loaded || err)
    return <RecoveryScreen reason={!loaded ? "storage" : "fonts"} retry={retry} />;
  return fonts ? <Main start={loaded} /> : null;
}

class AppBoundary extends Component {
  state = { failed: false, attempt: 0 };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    hideSplash();
  }

  retry = () => {
    this.setState({ failed: false, attempt: this.state.attempt + 1 });
  };

  render() {
    return this.state.failed
      ? <RecoveryScreen reason="render" retry={this.retry} />
      : <Startup key={this.state.attempt} retry={this.retry} />;
  }
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AppBoundary />
    </SafeAreaProvider>
  );
}
