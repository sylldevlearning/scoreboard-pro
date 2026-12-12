import { useCallback, useEffect, useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DEFAULT_TEAM_COLORS, isTeamColorKey, type TeamColorKey, type TeamColors } from "@/theme/teamColors";

export const teamColorsStorageKey = (sport: string) => `team_colors_${sport}`;

// One shared value per sport: the score screen and the picker in its menu
// read the same colours, and a change shows on both at once.
const cache = new Map<string, TeamColors>();
const loading = new Set<string>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function parse(raw: string | null): TeamColors {
  if (!raw) return DEFAULT_TEAM_COLORS;
  try {
    const saved = JSON.parse(raw);
    return {
      A: isTeamColorKey(saved?.A) ? saved.A : DEFAULT_TEAM_COLORS.A,
      B: isTeamColorKey(saved?.B) ? saved.B : DEFAULT_TEAM_COLORS.B,
    };
  } catch {
    return DEFAULT_TEAM_COLORS;
  }
}

function load(sport: string) {
  if (cache.has(sport) || loading.has(sport)) return;
  loading.add(sport);
  AsyncStorage.getItem(teamColorsStorageKey(sport))
    .then((raw) => {
      // A choice made while loading wins over the saved one.
      if (!cache.has(sport)) cache.set(sport, parse(raw));
    })
    .catch(() => {})
    .finally(() => {
      loading.delete(sport);
      notify();
    });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Only for tests: forget the colours read so far. */
export function resetTeamColorsCache() {
  cache.clear();
  loading.clear();
}

/**
 * Team colours for a sport (A blue / B red by default), saved per sport: a
 * football team can wear green while the volleyball team wears yellow.
 */
export function useTeamColors(sport: string) {
  useEffect(() => load(sport), [sport]);
  const colors = useSyncExternalStore(subscribe, () => cache.get(sport) ?? DEFAULT_TEAM_COLORS);

  const setColor = useCallback(
    (team: "A" | "B", color: TeamColorKey) => {
      const next = { ...(cache.get(sport) ?? DEFAULT_TEAM_COLORS), [team]: color };
      cache.set(sport, next);
      notify();
      AsyncStorage.setItem(teamColorsStorageKey(sport), JSON.stringify(next)).catch(() => {});
    },
    [sport],
  );

  return { colors, setColor };
}
