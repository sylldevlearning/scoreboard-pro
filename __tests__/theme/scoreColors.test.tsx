import React from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import ScoreColorPicker from "@/components/ScoreColorPicker";
import ScoreScreen from "@/components/ScoreScreen";
import GameClock from "@/components/GameClock";
import { AppSettingsProvider, DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, parseSettings } from "@/contexts/AppSettings";
import { SCORE_COLORS, SCORE_COLOR_KEYS, contrastRatio, normalizeHexColor } from "@/theme/scoreColors";
import { THEMES, withScoreColors } from "@/theme";

const saved = async () => JSON.parse((await AsyncStorage.getItem(SETTINGS_STORAGE_KEY)) ?? "{}");

describe("score colour palette", () => {
  it("offers at least the 12 required colours", () => {
    expect(SCORE_COLOR_KEYS).toEqual(
      expect.arrayContaining(["black", "white", "blue", "green", "red", "orange", "purple", "grey", "yellow", "cyan", "brown", "pink"]),
    );
  });

  it.each([
    ["#ABCDEF", "#abcdef"],
    ["abcdef", "#abcdef"],
    ["#fff", "#ffffff"],
    [" #123456 ", "#123456"],
    ["#12345", null],
    ["red", null],
    [42, null],
    [null, null],
  ])("normalizeHexColor(%p) → %p", (input, expected) => {
    expect(normalizeHexColor(input)).toBe(expected);
  });

  it("computes the WCAG contrast", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#757575", "#757575")).toBeCloseTo(1, 5);
  });
});

describe("score colours in the theme", () => {
  it("default to the theme's background and text", () => {
    expect(DEFAULT_SETTINGS.scoreBackground).toBeNull();
    expect(DEFAULT_SETTINGS.scoreText).toBeNull();
    expect(THEMES.dark.scoreBackground).toBe(THEMES.dark.background);
    expect(THEMES.light.scoreText).toBe(THEMES.light.text);
  });

  it("take the user's colours, whatever the theme", () => {
    const th = withScoreColors(THEMES.light, "#1e63d6", "#ffd600");
    expect(th.scoreBackground).toBe("#1e63d6");
    expect(th.scoreText).toBe("#ffd600");
    // the rest of the app keeps the theme
    expect(th.background).toBe(THEMES.light.background);
    expect(th.text).toBe(THEMES.light.text);
  });

  it("never fade the text in outdoor (no grey)", () => {
    expect(withScoreColors(THEMES.outdoor, null, "#e53935").scoreMuted).toBe("#e53935");
  });

  it("ignore broken saved colours", () => {
    expect(parseSettings(JSON.stringify({ scoreBackground: "#00F", scoreText: "nope" }))).toMatchObject({
      scoreBackground: "#0000ff",
      scoreText: null,
    });
    // the removed sport background switch is simply dropped
    expect(parseSettings(JSON.stringify({ sportBackgrounds: false }))).toEqual(DEFAULT_SETTINGS);
  });
});

describe("<ScoreColorPicker>", () => {
  beforeEach(() => AsyncStorage.clear());

  const renderAll = () =>
    render(
      <AppSettingsProvider>
        <ScoreColorPicker />
        <ScoreScreen>
          <GameClock seconds={600} fontSize={80} />
        </ScoreScreen>
      </AppSettingsProvider>,
    );

  it("colours the score screens of every sport, with a live preview, and saves it", async () => {
    const { getByLabelText, getByTestId, getByText } = renderAll();
    await act(async () => {});

    fireEvent.press(getByLabelText("Couleur de fond : Bleu"));
    fireEvent.press(getByLabelText("Couleur du texte : Jaune"));

    expect(getByTestId("score-colors-preview")).toHaveStyle({ backgroundColor: SCORE_COLORS.blue });
    expect(getByTestId("score-screen")).toHaveStyle({ backgroundColor: SCORE_COLORS.blue });
    expect(getByText("10:00")).toHaveStyle({ color: SCORE_COLORS.yellow });

    await waitFor(async () =>
      expect(await saved()).toMatchObject({ scoreBackground: SCORE_COLORS.blue, scoreText: SCORE_COLORS.yellow }),
    );
  });

  it("accepts a custom #hex colour", async () => {
    const { getByLabelText, getByTestId } = renderAll();
    await act(async () => {});
    fireEvent.changeText(getByLabelText("Couleur de fond : Personnalisée"), "#123456");
    expect(getByTestId("score-screen")).toHaveStyle({ backgroundColor: "#123456" });
  });

  it("« Auto » goes back to the theme's colours", async () => {
    await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ scoreBackground: "#e53935" }));
    const { getByLabelText, getByTestId } = renderAll();
    await waitFor(() => expect(getByTestId("score-screen")).toHaveStyle({ backgroundColor: "#e53935" }));
    fireEvent.press(getByLabelText("Couleur de fond : Auto"));
    expect(getByTestId("score-screen")).toHaveStyle({ backgroundColor: THEMES.dark.background });
  });

  it("warns when the text would be hard to read", async () => {
    const { getByLabelText, queryByTestId } = renderAll();
    await act(async () => {});
    expect(queryByTestId("score-colors-warning")).toBeNull();
    fireEvent.press(getByLabelText("Couleur de fond : Blanc"));
    fireEvent.press(getByLabelText("Couleur du texte : Jaune"));
    expect(queryByTestId("score-colors-warning")).not.toBeNull();
  });
});

