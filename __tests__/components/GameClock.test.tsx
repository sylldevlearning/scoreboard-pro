import React from "react";
import { Text } from "react-native";
import { render, fireEvent } from "@testing-library/react-native";
import GameClock from "@/components/GameClock";

describe("<GameClock>", () => {
  it("shows minutes and seconds at the given size", () => {
    const { getByText } = render(<GameClock seconds={2699} fontSize={120} />);
    const digits = getByText("44:59");
    expect(digits).toHaveStyle({ fontSize: 120 });
  });

  it("shows ▶ only when it can be started, and starts the clock", () => {
    const onStart = jest.fn();
    const { getByLabelText, rerender, queryByLabelText } = render(
      <GameClock seconds={600} fontSize={80} onStart={onStart} />,
    );
    fireEvent.press(getByLabelText("Démarrer le chrono"));
    expect(onStart).toHaveBeenCalled();

    rerender(<GameClock seconds={600} fontSize={80} />);
    expect(queryByLabelText("Démarrer le chrono")).toBeNull();
  });

  it("renders the label and the controls around the digits", () => {
    const { getByText } = render(
      <GameClock seconds={0} fontSize={60} label={<Text>Période 2</Text>} controls={<Text>⏸ Pause</Text>} />,
    );
    expect(getByText("Période 2")).toBeTruthy();
    expect(getByText("00:00")).toBeTruthy();
    expect(getByText("⏸ Pause")).toBeTruthy();
  });
});
