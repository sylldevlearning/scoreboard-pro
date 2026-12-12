import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const stoppageStorageKey = (sport: string) => `stoppage_${sport}`;
export const STOPPAGE_TICK_MS = 250;

/** Saved state: time accumulated so far + Date.now() of the current run (null when stopped). */
type Saved = { accumulatedMs: number; startedAt: number | null };

function parse(raw: string | null): Saved {
  try {
    const v = raw ? JSON.parse(raw) : null;
    const acc = Number(v?.accumulatedMs);
    const started = v?.startedAt === null || v?.startedAt === undefined ? null : Number(v.startedAt);
    return {
      accumulatedMs: Number.isFinite(acc) && acc > 0 ? acc : 0,
      startedAt: started !== null && Number.isFinite(started) && started <= Date.now() ? started : null,
    };
  } catch {
    return { accumulatedMs: 0, startedAt: null };
  }
}

/**
 * Stoppage / added time counter, separate from the match clock (which it
 * never touches). Counts up on the wall clock; the referee starts and stops
 * it as often as needed and the time adds up, until reset (new half).
 * Saved per sport, running or not: it survives the background and a kill.
 */
export function useStoppageTime(sport: string) {
  const [state, setState] = useState<Saved>({ accumulatedMs: 0, startedAt: null });
  const [now, setNow] = useState(() => Date.now());
  const loaded = useRef(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(stoppageStorageKey(sport))
      .then((raw) => {
        if (!cancelled && !loaded.current) setState(parse(raw));
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
      });
    return () => { cancelled = true; };
  }, [sport]);

  const persist = useCallback(
    (next: Saved) => {
      loaded.current = true;
      setState(next);
      AsyncStorage.setItem(stoppageStorageKey(sport), JSON.stringify(next)).catch(() => {});
    },
    [sport],
  );

  const running = state.startedAt !== null;

  // Refresh the display while counting, and at once when back from the background.
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), STOPPAGE_TICK_MS);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") setNow(Date.now());
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [running]);

  const elapsedMs = state.accumulatedMs + (state.startedAt === null ? 0 : Math.max(0, now - state.startedAt));

  const toggle = useCallback(() => {
    setState((s) => {
      const t = Date.now();
      const next: Saved =
        s.startedAt === null
          ? { accumulatedMs: s.accumulatedMs, startedAt: t }
          : { accumulatedMs: s.accumulatedMs + (t - s.startedAt), startedAt: null };
      AsyncStorage.setItem(stoppageStorageKey(sport), JSON.stringify(next)).catch(() => {});
      loaded.current = true;
      setNow(t);
      return next;
    });
  }, [sport]);

  const reset = useCallback(() => persist({ accumulatedMs: 0, startedAt: null }), [persist]);

  return { seconds: Math.floor(elapsedMs / 1000), running, toggle, reset };
}

/** "+5:07" — added time, minutes not padded. */
export function formatStoppage(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `+${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
}
