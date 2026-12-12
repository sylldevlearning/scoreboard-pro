import { renderHook, act } from "@testing-library/react-native";
import { AppState } from "react-native";
import { useGameTimer, TIMER_TICK_MS } from "@/hooks/useGameTimer";

describe("useGameTimer", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("initial state: timeLeft=0, isRunning=false", () => {
    const { result } = renderHook(() => useGameTimer());
    expect(result.current.timeLeft).toBe(0);
    expect(result.current.isRunning).toBe(false);
  });

  it("start() sets timeLeft to durationMinutes*60 and isRunning=true", () => {
    const { result } = renderHook(() => useGameTimer());
    act(() => { result.current.start(20); });
    expect(result.current.timeLeft).toBe(1200);
    expect(result.current.isRunning).toBe(true);
  });

  it("start() is ignored when already running", () => {
    const { result } = renderHook(() => useGameTimer());
    act(() => { result.current.start(10); });
    act(() => { result.current.start(45); }); // should be ignored
    expect(result.current.timeLeft).toBe(600);
  });

  it("timer decrements each second", () => {
    const { result } = renderHook(() => useGameTimer());
    act(() => { result.current.start(1); }); // 60 seconds
    act(() => { jest.advanceTimersByTime(5000); });
    expect(result.current.timeLeft).toBe(55);
  });

  it("stop() pauses the timer", () => {
    const { result } = renderHook(() => useGameTimer());
    act(() => { result.current.start(1); });
    act(() => { jest.advanceTimersByTime(10000); });
    act(() => { result.current.stop(); });
    const frozenTime = result.current.timeLeft;
    act(() => { jest.advanceTimersByTime(10000); });
    expect(result.current.timeLeft).toBe(frozenTime);
    expect(result.current.isRunning).toBe(false);
  });

  it("resume() continues from frozen timeLeft", () => {
    const { result } = renderHook(() => useGameTimer());
    act(() => { result.current.start(1); }); // 60s
    act(() => { jest.advanceTimersByTime(10000); }); // 50s left
    act(() => { result.current.stop(); });
    act(() => { result.current.resume(); });
    expect(result.current.isRunning).toBe(true);
    act(() => { jest.advanceTimersByTime(5000); });
    expect(result.current.timeLeft).toBe(45);
  });

  it("resume() is ignored when already running", () => {
    const { result } = renderHook(() => useGameTimer());
    act(() => { result.current.start(1); });
    act(() => { result.current.resume(); }); // no-op
    expect(result.current.isRunning).toBe(true);
    expect(result.current.timeLeft).toBe(60);
  });

  it("resume() is ignored when timeLeft=0", () => {
    const { result } = renderHook(() => useGameTimer());
    // timeLeft=0 by default, isRunning=false
    act(() => { result.current.resume(); });
    expect(result.current.isRunning).toBe(false);
  });

  it("reset() stops timer and sets timeLeft=0", () => {
    const { result } = renderHook(() => useGameTimer());
    act(() => { result.current.start(5); });
    act(() => { result.current.reset(); });
    expect(result.current.isRunning).toBe(false);
    expect(result.current.timeLeft).toBe(0);
  });

  it("calls onEnd callback when timer reaches 0", () => {
    const onEnd = jest.fn();
    const { result } = renderHook(() => useGameTimer(onEnd));
    act(() => { result.current.start(1); }); // 60s
    act(() => { jest.advanceTimersByTime(61000); });
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(result.current.isRunning).toBe(false);
    expect(result.current.timeLeft).toBe(0);
  });

  it("onEnd not called if timer is stopped before reaching 0", () => {
    const onEnd = jest.fn();
    const { result } = renderHook(() => useGameTimer(onEnd));
    act(() => { result.current.start(1); });
    act(() => { jest.advanceTimersByTime(30000); });
    act(() => { result.current.stop(); });
    act(() => { jest.advanceTimersByTime(60000); });
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("interval is cleared on unmount (no leak)", () => {
    const clearSpy = jest.spyOn(globalThis, "clearInterval");
    const { result, unmount } = renderHook(() => useGameTimer());
    act(() => { result.current.start(5); });
    unmount();
    // clearInterval called by stop() inside reset or cleanup
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });

  // The JS timers can stall (background, locked screen): the time left must
  // come from the clock, not from the number of ticks.
  it("follows the wall clock when ticks are delayed (background)", () => {
    const { result } = renderHook(() => useGameTimer());
    act(() => { result.current.start(1); }); // 60s
    // 30 s pass without any timer firing, then a single tick.
    act(() => { jest.setSystemTime(Date.now() + 30000); });
    act(() => { jest.advanceTimersByTime(TIMER_TICK_MS); });
    expect(result.current.timeLeft).toBe(30);
  });

  it("pause keeps the elapsed time across several pause / resume", () => {
    const { result } = renderHook(() => useGameTimer());
    act(() => { result.current.start(1); });
    act(() => { jest.advanceTimersByTime(10500); });
    act(() => { result.current.stop(); });
    act(() => { jest.setSystemTime(Date.now() + 60000); }); // paused: ignored
    act(() => { result.current.resume(); });
    act(() => { jest.advanceTimersByTime(9500); });
    expect(result.current.timeLeft).toBe(40);
  });

  it("ends (onEnd once) when the clock jumped past the end", () => {
    const onEnd = jest.fn();
    const { result } = renderHook(() => useGameTimer(onEnd));
    act(() => { result.current.start(1); });
    act(() => { jest.setSystemTime(Date.now() + 5 * 60000); });
    act(() => { jest.advanceTimersByTime(TIMER_TICK_MS * 4); });
    expect(result.current.timeLeft).toBe(0);
    expect(result.current.isRunning).toBe(false);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("getSnapshot() / restore(): the clock comes back paused where it was", () => {
    const first = renderHook(() => useGameTimer());
    act(() => { first.result.current.start(20); });
    act(() => { jest.advanceTimersByTime(65000); });
    const snapshot = first.result.current.getSnapshot();
    expect(snapshot).toEqual({ durationMs: 1200000, elapsedMs: 65000 });
    first.unmount();

    // App killed, relaunched later: the time spent away is not counted.
    act(() => { jest.setSystemTime(Date.now() + 10 * 60000); });
    const { result } = renderHook(() => useGameTimer());
    act(() => { result.current.restore(snapshot); });
    expect(result.current.isRunning).toBe(false);
    expect(result.current.timeLeft).toBe(1135);
    act(() => { result.current.resume(); });
    act(() => { jest.advanceTimersByTime(5000); });
    expect(result.current.timeLeft).toBe(1130);
  });

  it("restore() ignores an empty snapshot (clock never started)", () => {
    const { result } = renderHook(() => useGameTimer());
    act(() => { result.current.restore({ durationMs: 0, elapsedMs: 0 }); });
    expect(result.current.timeLeft).toBe(0);
    expect(result.current.isRunning).toBe(false);
  });

  it("start() returns false when already running (double-tap guard)", () => {
    const { result } = renderHook(() => useGameTimer());
    let first = false, second = true;
    act(() => {
      first = result.current.start(0.5);
      second = result.current.start(0.5); // same tick, before any re-render
    });
    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(result.current.timeLeft).toBe(30);
  });

  it("a 30 s timeout follows the wall clock and can be restored running", () => {
    const onEnd = jest.fn();
    const first = renderHook(() => useGameTimer(onEnd));
    act(() => { first.result.current.start(0.5); });
    act(() => { jest.setSystemTime(Date.now() + 12000); });
    act(() => { jest.advanceTimersByTime(TIMER_TICK_MS); });
    expect(first.result.current.timeLeft).toBe(18);
    const snapshot = first.result.current.getSnapshot();
    first.unmount();

    const { result } = renderHook(() => useGameTimer(onEnd));
    act(() => { result.current.restore(snapshot); result.current.resume(); });
    expect(result.current.isRunning).toBe(true);
    act(() => { jest.advanceTimersByTime(18000); });
    expect(result.current.timeLeft).toBe(0);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("a paused clock stays paused through background / foreground", () => {
    const { result } = renderHook(() => useGameTimer());
    act(() => { result.current.start(10); });
    act(() => { jest.advanceTimersByTime(30_000); });
    act(() => { result.current.stop(); });
    const paused = result.current.timeLeft;

    // the app goes to the background for 5 minutes, then comes back
    const handlers = (AppState.addEventListener as jest.Mock).mock.calls.map((c) => c[1]);
    act(() => { handlers.forEach((h) => h("background")); });
    act(() => { jest.advanceTimersByTime(300_000); });
    act(() => { handlers.forEach((h) => h("active")); });

    expect(result.current.isRunning).toBe(false);
    expect(result.current.timeLeft).toBe(paused);
    // and it is saved paused, at the same point
    expect(result.current.getSnapshot()).toEqual({ durationMs: 600_000, elapsedMs: 30_000 });
  });
});
