import { Vibration } from "react-native";
import { renderHook, act } from "@testing-library/react-native";
import { useEndWarning, END_WARNING_VIBRATION_MS } from "@/hooks/useEndWarning";
import { useGameTimer } from "@/hooks/useGameTimer";

describe("useEndWarning", () => {
  let vibrate: jest.SpyInstance;
  beforeEach(() => {
    vibrate = jest.spyOn(Vibration, "vibrate").mockImplementation(() => {});
  });
  afterEach(() => vibrate.mockRestore());

  const run = (initial: { s: number; running: boolean }) =>
    renderHook((p: { s: number; running: boolean }) => useEndWarning(p.s, p.running), { initialProps: initial });

  it("vibrates once, briefly, when the running clock reaches 10 s", () => {
    const { rerender } = run({ s: 12, running: true });
    rerender({ s: 11, running: true });
    expect(vibrate).not.toHaveBeenCalled();
    rerender({ s: 10, running: true });
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(vibrate).toHaveBeenCalledWith(END_WARNING_VIBRATION_MS);
    for (const s of [9, 8, 5, 1]) rerender({ s, running: true });
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it("doesn't vibrate while paused", () => {
    const { rerender } = run({ s: 11, running: false });
    rerender({ s: 10, running: false });
    rerender({ s: 9, running: false });
    expect(vibrate).not.toHaveBeenCalled();
  });

  it("doesn't vibrate when a match is resumed already under 10 s", () => {
    const { rerender } = run({ s: 0, running: false });
    rerender({ s: 5, running: false }); // restored at 0:05
    rerender({ s: 5, running: true }); // ▶
    rerender({ s: 4, running: true });
    expect(vibrate).not.toHaveBeenCalled();
  });

  it("vibrates again in the next period", () => {
    const { rerender } = run({ s: 11, running: true });
    rerender({ s: 10, running: true });
    rerender({ s: 0, running: false }); // end of the period
    rerender({ s: 900, running: true }); // next period
    rerender({ s: 11, running: true });
    rerender({ s: 10, running: true });
    expect(vibrate).toHaveBeenCalledTimes(2);
  });

  it("works with the real match clock (wall clock)", () => {
    jest.useFakeTimers();
    const { result } = renderHook(() => {
      const clock = useGameTimer();
      useEndWarning(clock.timeLeft, clock.isRunning);
      return clock;
    });
    act(() => { result.current.start(0.5); }); // 30 s
    act(() => { jest.advanceTimersByTime(19_000); });
    expect(vibrate).not.toHaveBeenCalled();
    act(() => { jest.advanceTimersByTime(1_500); });
    expect(vibrate).toHaveBeenCalledTimes(1);
    act(() => { jest.advanceTimersByTime(10_000); });
    expect(vibrate).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
