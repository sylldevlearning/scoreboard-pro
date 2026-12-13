import React from "react";
import { Vibration } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { render, fireEvent, act, renderHook } from "@testing-library/react-native";
import FootballScore, { PERIOD_END_ALERT_MS } from "@/app/football/score";
import RugbyScore from "@/app/rugby/score";
import { tutorialSeenKey } from "@/hooks/useSportTutorial";
import { useStoppageTime } from "@/hooks/useStoppageTime";
import { countUpSeconds } from "@/utils/matchClock";

jest.mock("expo-keep-awake", () => ({ useKeepAwake: jest.fn() }));

const flush = () => act(async () => {});

describe("countUpSeconds", () => {
  it("counts up across the halves: 0 → 45:00 → 90:00", () => {
    const H = 45 * 60;
    expect(countUpSeconds(0, H, 0)).toBe(0); // before kick-off
    expect(countUpSeconds(1, H, H)).toBe(0);
    expect(countUpSeconds(1, H, H - 61)).toBe(61);
    expect(countUpSeconds(1, H, 0)).toBe(H); // 45:00, half over
    expect(countUpSeconds(2, H, H)).toBe(H); // 2nd half starts at 45:00
    expect(countUpSeconds(2, H, 0)).toBe(2 * H); // 90:00
  });
});

describe("useStoppageTime countdown", () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    await AsyncStorage.clear();
  });
  afterEach(() => jest.useRealTimers());

  it("counts the added time down; more added time during it adds to what is left", async () => {
    const onEnd = jest.fn();
    const { result } = renderHook(() => useStoppageTime("football", { onCountdownEnd: onEnd }));
    await flush();
    act(() => { result.current.toggle(); });
    act(() => { jest.advanceTimersByTime(30_000); });
    act(() => { result.current.toggle(); }); // 30 s added
    act(() => { result.current.startCountdown(); });
    expect(result.current.countingDown).toBe(true);
    act(() => { jest.advanceTimersByTime(10_000); });
    expect(result.current.seconds).toBe(20);

    // a new stoppage during the countdown: what is left stays still meanwhile
    act(() => { result.current.toggle(); });
    act(() => { jest.advanceTimersByTime(15_000); });
    expect(result.current.seconds).toBe(20);
    act(() => { result.current.toggle(); });
    act(() => { jest.advanceTimersByTime(19_000); });
    expect(result.current.seconds).toBe(1);
    expect(onEnd).not.toHaveBeenCalled();
    act(() => { jest.advanceTimersByTime(1_500); });
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(result.current.countingDown).toBe(false);
    expect(result.current.seconds).toBe(0);
  });

  it("no added time: the period ends as soon as the countdown starts", async () => {
    const onEnd = jest.fn();
    const { result } = renderHook(() => useStoppageTime("football", { onCountdownEnd: onEnd }));
    await flush();
    act(() => { result.current.startCountdown(); });
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("the countdown can be paused, and ↺ still resets everything", async () => {
    const { result } = renderHook(() => useStoppageTime("football"));
    await flush();
    act(() => { result.current.toggle(); });
    act(() => { jest.advanceTimersByTime(60_000); });
    act(() => { result.current.toggle(); });
    act(() => { result.current.startCountdown(); });
    act(() => { jest.advanceTimersByTime(10_000); });
    act(() => { result.current.toggleCountdown(); }); // pause
    act(() => { jest.advanceTimersByTime(20_000); });
    expect(result.current.seconds).toBe(50);
    expect(result.current.countdownRunning).toBe(false);
    act(() => { result.current.reset(); });
    expect(result.current.countingDown).toBe(false);
    expect(result.current.seconds).toBe(0);
  });
});

type Screen = ReturnType<typeof render>;

/** Opens ☰ and sets the half length to `minutes`. */
function setHalf(screen: Screen, minutes: number) {
  fireEvent.press(screen.getByLabelText("Paramètres"));
  fireEvent.changeText(screen.getByPlaceholderText("Durée mi-temps (min)"), String(minutes));
  fireEvent.press(screen.getByLabelText("Valider"));
}

const digits = (screen: Screen) => screen.getByTestId("clock-digits").props.children;

describe("football clock", () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    await AsyncStorage.clear();
    await AsyncStorage.setItem(tutorialSeenKey("football"), "1");
    jest.spyOn(Vibration, "vibrate").mockImplementation(() => {});
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("counts up 0 → 45 → 90; the added time counts down at the end of each half", async () => {
    const screen = render(<FootballScore />);
    await flush();
    setHalf(screen, 1);
    expect(digits(screen)).toBe("00:00");

    fireEvent.press(screen.getByTestId("clock-toggle")); // kick-off
    act(() => { jest.advanceTimersByTime(20_000); });
    expect(digits(screen)).toBe("00:20");

    // 15 s of stoppage counted during the half
    fireEvent.press(screen.getByTestId("stoppage-toggle"));
    act(() => { jest.advanceTimersByTime(15_000); });
    fireEvent.press(screen.getByTestId("stoppage-toggle"));
    expect(screen.getByTestId("stoppage-time")).toHaveTextContent("+0:15");

    // end of regulation time: the clock stops at 01:00, the added time counts down
    act(() => { jest.advanceTimersByTime(26_000); });
    expect(digits(screen)).toBe("01:00");
    act(() => { jest.advanceTimersByTime(5_000); });
    expect(digits(screen)).toBe("01:00");
    expect(screen.getByTestId("stoppage-time")).toHaveTextContent(/\+0:1[01]/);

    // added again during the countdown (stoppage in added time)
    fireEvent.press(screen.getByTestId("stoppage-toggle"));
    act(() => { jest.advanceTimersByTime(5_000); });
    fireEvent.press(screen.getByTestId("stoppage-toggle"));
    expect(Vibration.vibrate).not.toHaveBeenCalledWith(expect.any(Array));

    // countdown over: vibration + red blinking clock for 5 s
    act(() => { jest.advanceTimersByTime(12_000); });
    expect(Vibration.vibrate).toHaveBeenCalledWith(expect.any(Array));
    expect(screen.getByTestId("clock-digits")).toHaveStyle({ color: "#e53935" });
    act(() => { jest.advanceTimersByTime(PERIOD_END_ALERT_MS); });
    expect(screen.getByTestId("clock-digits")).not.toHaveStyle({ color: "#e53935" });
    expect(screen.getByTestId("stoppage-time")).toHaveTextContent("⏱+");

    // 2nd half from 01:00 to 02:00, then the match is over (no more ▶)
    fireEvent.press(screen.getByTestId("clock-toggle"));
    act(() => { jest.advanceTimersByTime(30_000); });
    expect(digits(screen)).toBe("01:30");
    act(() => { jest.advanceTimersByTime(31_000); });
    expect(digits(screen)).toBe("02:00");
    act(() => { jest.advanceTimersByTime(1_000); });
    expect(screen.queryByTestId("clock-toggle")).toBeNull();
  });

  it("⏸ pauses the added-time countdown", async () => {
    const screen = render(<FootballScore />);
    await flush();
    setHalf(screen, 1);
    fireEvent.press(screen.getByTestId("clock-toggle"));
    fireEvent.press(screen.getByTestId("stoppage-toggle"));
    act(() => { jest.advanceTimersByTime(30_000); });
    fireEvent.press(screen.getByTestId("stoppage-toggle"));
    act(() => { jest.advanceTimersByTime(30_500); }); // half over at 01:00
    expect(digits(screen)).toBe("01:00");
    act(() => { jest.advanceTimersByTime(10_000); }); // 10 s counted down
    expect(screen.getByTestId("stoppage-time")).toHaveTextContent(/\+0:2\d/);
    fireEvent.press(screen.getByTestId("clock-toggle")); // ⏸
    const left = screen.getByTestId("stoppage-time").props.children;
    act(() => { jest.advanceTimersByTime(20_000); });
    expect(screen.getByTestId("stoppage-time").props.children).toBe(left);
  });
});

describe("rugby clock", () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    await AsyncStorage.clear();
    await AsyncStorage.setItem(tutorialSeenKey("rugby"), "1");
  });
  afterEach(() => jest.useRealTimers());

  it("counts up 0 → 40 → 80 with pause, and has no added time", async () => {
    const screen = render(<RugbyScore />);
    await flush();
    expect(screen.queryByTestId("stoppage-toggle")).toBeNull();
    setHalf(screen, 1);
    fireEvent.press(screen.getByTestId("clock-toggle"));
    act(() => { jest.advanceTimersByTime(10_000); });
    fireEvent.press(screen.getByTestId("clock-toggle")); // ⏸ stoppage in play
    act(() => { jest.advanceTimersByTime(30_000); });
    expect(digits(screen)).toBe("00:10");
    fireEvent.press(screen.getByTestId("clock-toggle")); // ▶
    act(() => { jest.advanceTimersByTime(51_000); });
    expect(digits(screen)).toBe("01:00"); // end of the 1st half: stops there
    fireEvent.press(screen.getByTestId("clock-toggle")); // 2nd half
    act(() => { jest.advanceTimersByTime(61_000); });
    expect(digits(screen)).toBe("02:00");
    expect(screen.queryByTestId("clock-toggle")).toBeNull();
  });
});
