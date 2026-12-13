import { useContext } from "react";
import { SafeAreaInsetsContext, type EdgeInsets } from "react-native-safe-area-context";

/**
 * Space kept between the safe area and any control, in dp: the safe area
 * stops at the notch / punch-hole camera and the system bars, but not at the
 * rounded corners of the screen, which can still clip a button there.
 */
export const SAFE_MARGIN = 16;

const NO_INSETS: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

/** The safe area insets (zero outside a SafeAreaProvider, e.g. unit tests). */
export function useSafeInsets(): EdgeInsets {
  return useContext(SafeAreaInsetsContext) ?? NO_INSETS;
}

/** Padding that keeps content inside the safe area, plus `margin` on every side. */
export function useSafePadding(margin: number = SAFE_MARGIN) {
  const i = useSafeInsets();
  return {
    paddingTop: i.top + margin,
    paddingRight: i.right + margin,
    paddingBottom: i.bottom + margin,
    paddingLeft: i.left + margin,
  };
}
