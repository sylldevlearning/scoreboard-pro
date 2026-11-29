import { useState, useRef, useCallback, useEffect } from "react";
import { AppState } from "react-native";

/** What is saved to restore the clock after the app was killed. */
export type TimerSnapshot = { durationMs: number; elapsedMs: number };

type UseGameTimer = {
  /** Seconds left, rounded up (shows 0:01 until the very end). */
  timeLeft: number;
  isRunning: boolean;
  /** Returns false (and does nothing) when the clock is already running. */
  start: (durationMinutes: number) => boolean;
  stop: () => void;
  resume: () => void;
  reset: () => void;
  /** Current duration and elapsed time (read when saving). */
  getSnapshot: () => TimerSnapshot;
  /** Puts the clock back where a snapshot left it, paused. */
  restore: (snapshot: TimerSnapshot) => void;
};

/** How often the display is refreshed; the time itself comes from the clock. */
export const TIMER_TICK_MS = 250;

/**
 * Countdown based on the wall clock: the time left is computed from
 * Date.now() on every tick, never by counting ticks. Background, a locked
 * screen or a busy JS thread delay the display, not the time.
 *
 * elapsed = time accumulated before the last pause + (now - startedAt)
 */
export function useGameTimer(onEnd?: () => void): UseGameTimer {
  const [timeLeft, setTimeLeft] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const durationMsRef = useRef(0);
  const accumulatedMsRef = useRef(0);
  // Date.now() when the current run started; null while paused / stopped.
  const startedAtRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Keep onEnd stable without requiring the caller to memoize it
  const onEndRef = useRef(onEnd);
  useEffect(() => {
    onEndRef.current = onEnd;
  });

  const elapsedMs = () =>
    accumulatedMsRef.current +
    (startedAtRef.current === null ? 0 : Date.now() - startedAtRef.current);

  const secondsLeft = () =>
    Math.max(0, Math.ceil((durationMsRef.current - elapsedMs()) / 1000));

  const clearTick = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const tick = useCallback(() => {
    if (startedAtRef.current === null) return;
    const left = secondsLeft();
    setTimeLeft(left);
    if (left === 0) {
      clearTick();
      accumulatedMsRef.current = durationMsRef.current;
      startedAtRef.current = null;
      setIsRunning(false);
      onEndRef.current?.();
    }
  }, []);

  const run = useCallback(() => {
    startedAtRef.current = Date.now();
    setIsRunning(true);
    setTimeLeft(secondsLeft());
    clearTick();
    timerRef.current = setInterval(tick, TIMER_TICK_MS);
  }, [tick]);

  // Clear interval on unmount to prevent leaks
  useEffect(() => clearTick, []);

  // Back from the background: refresh at once instead of on the next tick.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") tick();
    });
    return () => sub.remove();
  }, [tick]);

  const stop = useCallback(() => {
    if (startedAtRef.current !== null) {
      accumulatedMsRef.current += Date.now() - startedAtRef.current;
      startedAtRef.current = null;
    }
    clearTick();
    setIsRunning(false);
    setTimeLeft(secondsLeft());
  }, []);

  const start = useCallback(
    (durationMinutes: number) => {
      if (startedAtRef.current !== null) return false;
      durationMsRef.current = durationMinutes * 60_000;
      accumulatedMsRef.current = 0;
      run();
      return true;
    },
    [run]
  );

  const resume = useCallback(() => {
    if (startedAtRef.current !== null || secondsLeft() === 0) return;
    run();
  }, [run]);

  const reset = useCallback(() => {
    stop();
    durationMsRef.current = 0;
    accumulatedMsRef.current = 0;
    setTimeLeft(0);
  }, [stop]);

  const getSnapshot = useCallback(
    (): TimerSnapshot => ({ durationMs: durationMsRef.current, elapsedMs: elapsedMs() }),
    []
  );

  // Restored paused: the players restart the clock themselves (▶).
  const restore = useCallback(
    ({ durationMs, elapsedMs: elapsed }: TimerSnapshot) => {
      if (!(durationMs > 0)) return;
      clearTick();
      startedAtRef.current = null;
      durationMsRef.current = durationMs;
      accumulatedMsRef.current = Math.min(Math.max(0, elapsed), durationMs);
      setIsRunning(false);
      setTimeLeft(secondsLeft());
    },
    []
  );

  return { timeLeft, isRunning, start, stop, resume, reset, getSnapshot, restore };
}
