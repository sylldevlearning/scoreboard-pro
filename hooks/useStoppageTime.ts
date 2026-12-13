import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const stoppageStorageKey = (sport: string) => `stoppage_${sport}`;
export const STOPPAGE_TICK_MS = 250;

/** Countdown of the added time once the period's regulation time is up. */
type Countdown = { elapsedMs: number; startedAt: number | null };

/**
 * Saved state: added time accumulated so far + Date.now() of the current
 * accumulation (null when stopped), and the countdown when it is on.
 */
type Saved = { accumulatedMs: number; startedAt: number | null; countdown: Countdown | null };

const EMPTY: Saved = { accumulatedMs: 0, startedAt: null, countdown: null };

const validStart = (v: unknown): number | null => {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) && n <= Date.now() ? n : null;
};

function parse(raw: string | null): Saved {
  try {
    const v = raw ? JSON.parse(raw) : null;
    const acc = Number(v?.accumulatedMs);
    const cd = v?.countdown;
    const cdElapsed = Number(cd?.elapsedMs);
    return {
      accumulatedMs: Number.isFinite(acc) && acc > 0 ? acc : 0,
      startedAt: validStart(v?.startedAt),
      countdown: cd && typeof cd === "object"
        ? { elapsedMs: Number.isFinite(cdElapsed) && cdElapsed > 0 ? cdElapsed : 0, startedAt: validStart(cd.startedAt) }
        : null,
    };
  } catch {
    return EMPTY;
  }
}

type Options = {
  /** The countdown reached 0:00: the period is over. */
  onCountdownEnd?: () => void;
};

/**
 * Stoppage / added time counter, separate from the match clock (which it
 * never touches). Counts up on the wall clock; the referee starts and stops
 * it as often as needed and the time adds up, until reset.
 *
 * Football: when the period's regulation time is up, startCountdown() makes
 * it count down what was added. More added time can still be counted during
 * the countdown (⏱+): it adds to what is left, which stays still meanwhile.
 * At 0:00 onCountdownEnd is called and the counter goes back to zero.
 *
 * Saved per sport, running or not: it survives the background and a kill.
 */
export function useStoppageTime(sport: string, { onCountdownEnd }: Options = {}) {
  const [state, setState] = useState<Saved>(EMPTY);
  const [now, setNow] = useState(() => Date.now());
  const loaded = useRef(false);
  const onEndRef = useRef(onCountdownEnd);
  useEffect(() => { onEndRef.current = onCountdownEnd; });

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

  /** Applies a change to the latest state and saves it. */
  const change = useCallback(
    (make: (s: Saved, t: number) => Saved) => {
      setState((s) => {
        const t = Date.now();
        const next = make(s, t);
        AsyncStorage.setItem(stoppageStorageKey(sport), JSON.stringify(next)).catch(() => {});
        loaded.current = true;
        setNow(t);
        return next;
      });
    },
    [sport],
  );

  const running = state.startedAt !== null;
  const countingDown = state.countdown !== null;
  const countdownRunning = state.countdown?.startedAt != null;

  // Refresh the display while counting, and at once when back from the background.
  const ticking = running || countdownRunning;
  useEffect(() => {
    if (!ticking) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), STOPPAGE_TICK_MS);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") setNow(Date.now());
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [ticking]);

  const since = (startedAt: number | null) => (startedAt === null ? 0 : Math.max(0, now - startedAt));
  const addedMs = state.accumulatedMs + since(state.startedAt);
  const countedDownMs = state.countdown ? state.countdown.elapsedMs + since(state.countdown.startedAt) : 0;
  const remainingMs = Math.max(0, addedMs - countedDownMs);

  // End of the countdown: the period is over.
  const finished = countingDown && countdownRunning && remainingMs <= 0;
  useEffect(() => {
    if (!finished) return;
    change(() => EMPTY);
    onEndRef.current?.();
  }, [finished, change]);

  /** Starts / stops counting added time (also during the countdown). */
  const toggle = useCallback(() => {
    change((s, t) =>
      s.startedAt === null
        ? { ...s, startedAt: t }
        : { ...s, accumulatedMs: s.accumulatedMs + (t - s.startedAt), startedAt: null },
    );
  }, [change]);

  /** Regulation time is up: count the added time down (ends at once if there is none). */
  const startCountdown = useCallback(() => {
    change((s, t) => ({ ...s, countdown: { elapsedMs: 0, startedAt: t } }));
  }, [change]);

  /** Pauses / resumes the countdown (the match clock's ⏸ / ▶). */
  const toggleCountdown = useCallback(() => {
    change((s, t) => {
      if (!s.countdown) return s;
      const { elapsedMs, startedAt } = s.countdown;
      return {
        ...s,
        countdown: startedAt === null
          ? { elapsedMs, startedAt: t }
          : { elapsedMs: elapsedMs + (t - startedAt), startedAt: null },
      };
    });
  }, [change]);

  const reset = useCallback(() => change(() => EMPTY), [change]);

  return {
    /** Shown on the counter: added time, or what is left of it during the countdown. */
    seconds: countingDown ? Math.ceil(remainingMs / 1000) : Math.floor(addedMs / 1000),
    running,
    countingDown,
    countdownRunning,
    toggle,
    startCountdown,
    toggleCountdown,
    reset,
  };
}

/** "+5:07" — added time, minutes not padded. */
export function formatStoppage(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `+${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
}
