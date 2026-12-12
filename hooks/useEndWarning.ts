import { useEffect, useRef } from "react";
import { Vibration } from "react-native";

/** Seconds before the end of a period when the phone vibrates. */
export const END_WARNING_SECONDS = 10;
/** One short buzz: enough to alert the referee without being a nuisance. */
export const END_WARNING_VIBRATION_MS = 400;

/**
 * Vibrates once when a running clock reaches 10 s before the end of the
 * period (it counts down in every clock sport of the app).
 *
 * Only on the crossing itself, clock running: not while paused, not when a
 * match is resumed already under 10 s (e.g. restored at 0:05), and once per
 * period: going back above 10 s (a new period) re-arms it.
 */
export function useEndWarning(secondsLeft: number, running: boolean) {
  const previous = useRef<number | null>(null);

  useEffect(() => {
    const before = previous.current;
    previous.current = secondsLeft;
    if (!running || before === null) return;
    if (before > END_WARNING_SECONDS && secondsLeft <= END_WARNING_SECONDS && secondsLeft > 0) {
      Vibration.vibrate(END_WARNING_VIBRATION_MS);
    }
  }, [secondsLeft, running]);
}
