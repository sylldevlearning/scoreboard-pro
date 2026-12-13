/** Football and rugby: two halves, the clock counts up across them (0:00 → 45:00 → 90:00). */
export const HALVES = 2;

/**
 * The count-up match clock, in seconds: the halves already played plus the
 * time played in the current one. `period` is the half under way (0 before
 * kick-off); `timeLeft` the half timer's seconds left (0 when the half is up).
 */
export function countUpSeconds(period: number, halfSeconds: number, timeLeft: number): number {
  if (period <= 0 || !(halfSeconds > 0)) return 0;
  return (period - 1) * halfSeconds + Math.max(0, halfSeconds - timeLeft);
}
