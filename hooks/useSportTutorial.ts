import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SportKey } from "@/utils/sportOrder";

/** AsyncStorage flag: this sport's tutorial was seen (or skipped). */
export const tutorialSeenKey = (sport: SportKey) => `tutorial_seen_${sport}`;

/**
 * The sport's tutorial: shown the first time the sport is opened, then only
 * when asked again (replay, from the ☰ menu).
 */
export function useSportTutorial(sport: SportKey) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(tutorialSeenKey(sport))
      .then((seen) => { if (!cancelled && seen !== "1") setVisible(true); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [sport]);

  const close = useCallback(() => {
    setVisible(false);
    AsyncStorage.setItem(tutorialSeenKey(sport), "1").catch(() => {});
  }, [sport]);

  const replay = useCallback(() => setVisible(true), []);

  return { visible, close, replay };
}
