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
 */
export default function ImmersiveMode() {
  return (
    <>
      <StatusBar hidden />
      <NavigationBar hidden />
    </>
  );
}
