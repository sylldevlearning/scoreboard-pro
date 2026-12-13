import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { renderHook, act, render, fireEvent, waitFor } from "@testing-library/react-native";
import { useStoppageTime, stoppageStorageKey, formatStoppage } from "@/hooks/useStoppageTime";
import { useGameTimer } from "@/hooks/useGameTimer";
import StoppageTime from "@/components/StoppageTime";

const flush = () => act(async () => { await Promise.resolve(); });

describe("formatStoppage", () => {
  it.each([[0, "+0:00"], [5, "+0:05"], [65, "+1:05"], [300, "+5:00"], [-3, "+0:00"]])("%i → %s", (s, text) => {
    expect(formatStoppage(s)).toBe(text);
  });
});

describe("useStoppageTime", () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    await AsyncStorage.clear();
  });
  afterEach(() => jest.useRealTimers());

  it("adds up across several start / stop, without touching the match clock", async () => {
    const { result } = renderHook(() => ({ stoppage: useStoppageTime("football"), clock: useGameTimer() }));
    await flush();
    act(() => { result.current.clock.start(45); });
    act(() => { result.current.clock.stop(); });
    const clockBefore = result.current.clock.getSnapshot();

    act(() => { result.current.stoppage.toggle(); });
    act(() => { jest.advanceTimersByTime(90_000); });
    act(() => { result.current.stoppage.toggle(); });
    act(() => { jest.advanceTimersByTime(60_000); }); // stopped: doesn't count
    act(() => { result.current.stoppage.toggle(); });
    act(() => { jest.advanceTimersByTime(30_000); });
    act(() => { result.current.stoppage.toggle(); });

    expect(result.current.stoppage.seconds).toBe(120);
    expect(result.current.stoppage.running).toBe(false);
    expect(result.current.clock.getSnapshot()).toEqual(clockBefore);
  });

  it("is saved, and comes back still counting after the app was closed", async () => {
    const first = renderHook(() => useStoppageTime("rugby"));
    await flush();
    act(() => { first.result.current.toggle(); });
    act(() => { jest.advanceTimersByTime(20_000); });
    first.unmount();

    // 40 s later the app is opened again
    act(() => { jest.advanceTimersByTime(40_000); });
    const second = renderHook(() => useStoppageTime("rugby"));
    await flush();
    act(() => { jest.advanceTimersByTime(1_000); });
    expect(second.result.current.running).toBe(true);
    expect(second.result.current.seconds).toBe(61);
    expect(await AsyncStorage.getItem(stoppageStorageKey("football"))).toBeNull();
  });

  it("reset puts it back to 0 (new half)", async () => {
    const { result } = renderHook(() => useStoppageTime("hockey"));
    await flush();
    act(() => { result.current.toggle(); });
    act(() => { jest.advanceTimersByTime(5_000); });
    act(() => { result.current.toggle(); });
    act(() => { result.current.reset(); });
    expect(result.current.seconds).toBe(0);
    expect(JSON.parse((await AsyncStorage.getItem(stoppageStorageKey("hockey")))!)).toEqual({ accumulatedMs: 0, startedAt: null, countdown: null });
  });

  it("ignores a broken save", async () => {
    await AsyncStorage.setItem(stoppageStorageKey("basketball"), "{oops");
    const { result } = renderHook(() => useStoppageTime("basketball"));
    await flush();
    expect(result.current.seconds).toBe(0);
    expect(result.current.running).toBe(false);
  });
});

describe("<StoppageTime>", () => {
  it("shows a discreet ⏱+ button, then +X:XX, smaller than the clock", () => {
    const props = { running: false, onToggle: jest.fn(), onReset: jest.fn(), clockFont: 100 };
    const { getByTestId, rerender } = render(<StoppageTime seconds={0} {...props} />);
    expect(getByTestId("stoppage-time")).toHaveTextContent("⏱+");
    rerender(<StoppageTime seconds={185} {...props} />);
    expect(getByTestId("stoppage-time")).toHaveTextContent("+3:05");
    expect(getByTestId("stoppage-time")).toHaveStyle({ fontSize: 30 });
  });

  it("tap starts / stops; ↺ resets, only while stopped", async () => {
    const onToggle = jest.fn();
    const onReset = jest.fn();
    const { getByTestId, queryByTestId, rerender } = render(
      <StoppageTime seconds={0} running={false} onToggle={onToggle} onReset={onReset} clockFont={80} />,
    );
    expect(queryByTestId("stoppage-reset")).toBeNull();
    fireEvent.press(getByTestId("stoppage-toggle"));
    expect(onToggle).toHaveBeenCalledTimes(1);

    rerender(<StoppageTime seconds={42} running onToggle={onToggle} onReset={onReset} clockFont={80} />);
    expect(queryByTestId("stoppage-reset")).toBeNull();

    rerender(<StoppageTime seconds={42} running={false} onToggle={onToggle} onReset={onReset} clockFont={80} />);
    fireEvent.press(getByTestId("stoppage-reset"));
    await waitFor(() => expect(onReset).toHaveBeenCalledTimes(1));
  });
});
