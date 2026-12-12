import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import { NavigationBar } from "expo-navigation-bar";

/**
 * Full screen for the score screens: hides the status bar and the Android
 * navigation bar while mounted. The navigation bar is hidden in immersive
 * mode (BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE): a swipe from the edge shows it
 * for a moment, then it hides again.
 *
 * Both are declarative components backed by a props stack: when the screen
 * unmounts its entry is popped and the bars come back (home screen).
 *
 * Some Android versions show the bars again when the app comes back from the
 * background (notification, app switcher, screen lock), without the props
 * changing: they are hidden again whenever the app becomes active. Dialogs
 * (RN Modal) are separate windows: expo-navigation-bar hides the bar in them
 * too, and they are opened with statusBarTranslucent / navigationBarTranslucent
 * so they cover the whole screen instead of bringing the bars back.
 */
export default function ImmersiveMode() {
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const hide = () => NavigationBar.setHidden(true);
    hide();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") hide();
    });
    return () => sub.remove();
  }, []);

  return (
    <>
      <StatusBar hidden />
      <NavigationBar hidden />
    </>
  );
}
