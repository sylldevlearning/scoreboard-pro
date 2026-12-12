import React from "react";
import { Text } from "react-native";
import { render, fireEvent } from "@testing-library/react-native";
import GameClock from "@/components/GameClock";

describe("<GameClock>", () => {
  it("shows minutes and seconds at the given size", () => {
    const { getByText } = render(<GameClock seconds={2699} fontSize={120} />);
    expect(getByText("44:59")).toHaveStyle({ fontSize: 120 });
  });

  it("▶ starts the clock, ⏸ pauses it, ▶ resumes it", () => {
    const onToggle = jest.fn();
    const { getByLabelText, rerender } = render(<GameClock seconds={600} fontSize={80} onToggle={onToggle} />);
    fireEvent.press(getByLabelText("Démarrer le chrono"));

    rerender(<GameClock seconds={590} fontSize={80} running onToggle={onToggle} />);
    expect(getByLabelText("Mettre le chrono en pause")).toHaveTextContent("⏸");
    fireEvent.press(getByLabelText("Mettre le chrono en pause"));

    rerender(<GameClock seconds={590} fontSize={80} paused onToggle={onToggle} />);
    expect(getByLabelText("Reprendre le chrono")).toHaveTextContent("▶");
    fireEvent.press(getByLabelText("Reprendre le chrono"));
    expect(onToggle).toHaveBeenCalledTimes(3);
  });

  it("no button when the clock can't be controlled", () => {
    const { queryByTestId } = render(<GameClock seconds={600} fontSize={80} />);
    expect(queryByTestId("clock-toggle")).toBeNull();
  });

  it("a paused clock looks different (blinks, underlined)", () => {
    const { getByTestId, rerender } = render(<GameClock seconds={590} fontSize={80} running onToggle={jest.fn()} />);
    expect(getByTestId("clock-digits")).not.toHaveStyle({ textDecorationLine: "underline" });
    rerender(<GameClock seconds={590} fontSize={80} paused onToggle={jest.fn()} />);
    expect(getByTestId("clock-digits")).toHaveStyle({ textDecorationLine: "underline" });
  });

  it("renders the label and the controls around the digits", () => {
    const { getByText } = render(
      <GameClock seconds={0} fontSize={60} label={<Text>Période 2</Text>} controls={<Text>Période 3 ▶</Text>} />,
    );
    expect(getByText("Période 2")).toBeTruthy();
    expect(getByText("00:00")).toBeTruthy();
    expect(getByText("Période 3 ▶")).toBeTruthy();
  });
});
