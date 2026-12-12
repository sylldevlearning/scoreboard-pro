import * as ScreenOrientation from "expo-screen-orientation";
import type { OrientationLockMode } from "@/contexts/AppSettings";

const { OrientationLock } = ScreenOrientation;

/**
 * Orientation lock for a route:
 * - home screen (sport grid): portrait;
 * - score screens, "auto": follow the phone in every direction (ALL, the
 *   sensor decides, so it works even with the system auto-rotate off: the
 *   padlock button is the app's own lock);
 * - locked in landscape: LANDSCAPE is the sensor landscape on Android, so the
 *   180° flip towards the players keeps working;
 * - locked in portrait: upright portrait.
 */
export function orientationLockFor(pathname: string, mode: OrientationLockMode): ScreenOrientation.OrientationLock {
  if (pathname === "/") return OrientationLock.PORTRAIT_UP;
  if (mode === "landscape") return OrientationLock.LANDSCAPE;
  if (mode === "portrait") return OrientationLock.PORTRAIT_UP;
  return OrientationLock.ALL;
}
