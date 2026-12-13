import * as ScreenOrientation from "expo-screen-orientation";
import type { ScoreOrientation } from "@/contexts/AppSettings";

const { OrientationLock } = ScreenOrientation;

/**
 * Orientation lock for a route. The phone's sensor never chooses between
 * portrait and landscape on the score screens: only the 🔄 button does.
 * - home screen (sport grid): upright portrait;
 * - score screens in landscape (default): LANDSCAPE, the sensor landscape on
 *   Android: held upright the screen stays in landscape, and turning the
 *   phone 180° still flips it to face the players;
 * - score screens in portrait: upright portrait only (no 180° flip).
 */
export function orientationLockFor(pathname: string, mode: ScoreOrientation): ScreenOrientation.OrientationLock {
  if (pathname === "/") return OrientationLock.PORTRAIT_UP;
  return mode === "portrait" ? OrientationLock.PORTRAIT_UP : OrientationLock.LANDSCAPE;
}
