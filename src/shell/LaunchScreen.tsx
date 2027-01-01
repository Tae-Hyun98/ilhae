import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Image, Platform, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";

type Props = { ready: boolean; reveal: () => void; finish: () => void };

export function LaunchScreen({ ready, reveal, finish }: Props) {
  const opacity = useRef(new Animated.Value(1)).current;
  const [laidOut, setLayout] = useState(false);
  const [imageReady, setImage] = useState(false);
  const reduced = useRef(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      reduced.current = value;
    }).catch(() => {});
    // Never hold the native splash indefinitely if image decoding stalls.
    const fallback = setTimeout(() => setImage(true), 800);
    return () => clearTimeout(fallback);
  }, []);
  useEffect(() => {
    if (!laidOut || !imageReady) return;
    reveal();
    if (!ready) return;
    const animation = Animated.timing(opacity, {
      toValue: 0, duration: 220, useNativeDriver: Platform.OS !== "web",
    });
    const timer = setTimeout(() => {
      if (reduced.current) finish();
      else animation.start(({ finished }) => { if (finished) finish(); });
    }, 780);
    return () => { clearTimeout(timer); animation.stop(); };
  }, [laidOut, imageReady, ready, reveal, finish, opacity]);

  return (
    <Animated.View style={[styles.cover, { opacity }]} onLayout={() => setLayout(true)}
      accessible accessibilityLabel="일해서뭐남지" accessibilityViewIsModal>
      <StatusBar style="light" />
      <View style={styles.center}>
        <Image source={require("../../assets/splash.png")} style={styles.mark}
          resizeMode="contain" onLoadEnd={() => setImage(true)} />
        {ready && <View style={styles.copy}>
          <Text maxFontSizeMultiplier={1.25} style={styles.title}>일해서뭐남지</Text>
          <Text maxFontSizeMultiplier={1.25} style={styles.line}>오늘 번 돈, 내 시간으로 보면?</Text>
        </View>}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#006653",
    alignItems: "center", justifyContent: "center" },
  center: { width: "100%", alignItems: "center" },
  mark: { width: 168, height: 168 },
  copy: { position: "absolute", top: 158, alignItems: "center", gap: 10 },
  title: { fontFamily: "P800", fontSize: 33, letterSpacing: -1.4, color: "#fff" },
  line: { fontFamily: "P500", fontSize: 16, letterSpacing: -0.35, color: "#bcf4df" },
});
