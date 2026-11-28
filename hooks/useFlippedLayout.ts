import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import * as ScreenOrientation from "expo-screen-orientation";

const { Orientation } = ScreenOrientation;

/** A new orientation must hold this long before the layout follows it (phone lying flat). */
export const FLIP_DEBOUNCE_MS = 300;
/**
 * Android: expo-screen-orientation's listener relies on Dimensions changes, and
 * a 180° landscape → landscape turn doesn't change the dimensions, so no event
 * fires. The orientation is polled instead.
 */
export const FLIP_POLL_MS = 250;

const isLandscapeOrientation = (o: ScreenOrientation.Orientation) =>
  o === Orientation.LANDSCAPE_LEFT || o === Orientation.LANDSCAPE_RIGHT;

/**
 * Scoreboard mode: when the phone, in landscape, is turned 180° to face the
 * players, the system re-draws the screen the other way up. To keep each team
 * on the same physical side of the phone, the score screens swap the two team
 * panels while this returns true.
 *
 * The reference is the first landscape orientation seen on the screen: it is
 * "the phone facing me". The other landscape orientation is "flipped".
 */
export function useFlippedLayout(isLandscape: boolean): boolean {
  const [isFlipped, setIsFlipped] = useState(false);
  const referenceRef = useRef<ScreenOrientation.Orientation | null>(null);

  useEffect(() => {
    if (!isLandscape) return;
    let cancelled = false;
    let latest: ScreenOrientation.Orientation | null = null;
    let debounce: ReturnType<typeof setTimeout> | undefined;

    const onOrientation = (o: ScreenOrientation.Orientation) => {
      if (cancelled || !isLandscapeOrientation(o) || o === latest) return;
      latest = o;
      if (referenceRef.current === null) {
        referenceRef.current = o;
        setIsFlipped(false);
        return;
      }
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        if (!cancelled) setIsFlipped(o !== referenceRef.current);
      }, FLIP_DEBOUNCE_MS);
    };

    const read = () => {
      ScreenOrientation.getOrientationAsync().then(onOrientation, () => {});
    };
    read();
    const sub = ScreenOrientation.addOrientationChangeListener((e) =>
      onOrientation(e.orientationInfo.orientation),
    );
    const poll = Platform.OS === "android" ? setInterval(read, FLIP_POLL_MS) : undefined;

    return () => {
      cancelled = true;
      clearTimeout(debounce);
      clearInterval(poll);
      sub.remove();
    };
  }, [isLandscape]);

  return isLandscape && isFlipped;
}

/** Style for the row holding the two team panels when the layout is flipped. */
export const flippedRow = { flexDirection: "row-reverse" } as const;
