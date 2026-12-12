import React from "react";
import { renderHook, act, render, fireEvent } from "@testing-library/react-native";
import ScoreZoom from "@/components/ScoreZoom";
import { useScoreZoom, ZOOM_DURATION_MS } from "@/hooks/useScoreZoom";
import { THEMES } from "@/theme";
import FootballScore from "@/app/football/score";

jest.mock("expo-keep-awake", () => ({ useKeepAwake: jest.fn() }));

describe("useScoreZoom", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("closes by itself after a few seconds", () => {
    const { result } = renderHook(() => useScoreZoom());
    act(() => result.current.open());
    expect(result.current.visible).toBe(true);
    act(() => { jest.advanceTimersByTime(ZOOM_DURATION_MS - 100); });
    expect(result.current.visible).toBe(true);
    act(() => { jest.advanceTimersByTime(200); });
    expect(result.current.visible).toBe(false);
    expect(ZOOM_DURATION_MS).toBeGreaterThanOrEqual(3000);
    expect(ZOOM_DURATION_MS).toBeLessThanOrEqual(4000);
  });

  it("close() goes back at once", () => {
    const { result } = renderHook(() => useScoreZoom());
    act(() => result.current.open());
    act(() => result.current.close());
    expect(result.current.visible).toBe(false);
  });
});

describe("<ScoreZoom>", () => {
  it("shows only the two scores, on the score colours", () => {
    const { getByTestId, queryByText } = render(
      <ScoreZoom visible onClose={jest.fn()} scores={[3, 1]} isLandscape />,
    );
    expect(getByTestId("score-zoom-first")).toHaveTextContent("3");
    expect(getByTestId("score-zoom-second")).toHaveTextContent("1");
    expect(getByTestId("score-zoom")).toHaveStyle({ backgroundColor: THEMES.dark.scoreBackground });
    expect(getByTestId("score-zoom-first")).toHaveStyle({ color: THEMES.dark.scoreText });
    expect(queryByText(/:/)).toBeNull(); // no clock
  });

  it("keeps team A on its physical side when the phone is turned 180°", () => {
    const { getByTestId } = render(<ScoreZoom visible onClose={jest.fn()} scores={[3, 1]} isLandscape flipped />);
    expect(getByTestId("score-zoom-first")).toHaveTextContent("1");
  });

  it("a tap goes back at once", () => {
    const onClose = jest.fn();
    const { getByTestId } = render(<ScoreZoom visible onClose={onClose} scores={[0, 0]} isLandscape={false} />);
    fireEvent.press(getByTestId("score-zoom"));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("football screen", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("a tap still scores, a long press shows the zoom, the clock keeps running", async () => {
    const screen = render(<FootballScore />);
    await act(async () => {});
    const hint = "Appui long : afficher le score en plein écran";
    const [scoreA] = screen.getAllByHintText(hint);

    fireEvent.press(scoreA);
    expect(screen.getAllByText("1").length).toBeGreaterThan(0);

    fireEvent.press(screen.getByTestId("clock-toggle")); // start the half
    act(() => { jest.advanceTimersByTime(2_000); });
    const before = screen.getByTestId("clock-digits").props.children;

    fireEvent(scoreA, "longPress");
    expect(screen.getByTestId("score-zoom")).toBeTruthy();
    expect(screen.getByTestId("score-zoom-first")).toHaveTextContent("1");

    act(() => { jest.advanceTimersByTime(4_000); });
    expect(screen.queryByTestId("score-zoom")).toBeNull();
    // the clock kept counting during the zoom
    expect(screen.getByTestId("clock-digits").props.children).not.toBe(before);
    expect(screen.getAllByText("1").length).toBeGreaterThan(0); // the long press didn't score
  });
});
