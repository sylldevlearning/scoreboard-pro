import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import ScoreColorPicker from "@/components/ScoreColorPicker";
import ScoreScreen from "@/components/ScoreScreen";
import GameClock from "@/components/GameClock";
import { AppSettingsProvider, DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, parseSettings } from "@/contexts/AppSettings";
import {
  MIN_SCORE_CONTRAST,
  contrastRatio,
  hexToHsl,
  hslToHex,
  normalizeHexColor,
  readableTextOn,
} from "@/theme/scoreColors";
import { THEMES, withScoreColors } from "@/theme";

const saved = async () => JSON.parse((await AsyncStorage.getItem(SETTINGS_STORAGE_KEY)) ?? "{}");

describe("colour helpers", () => {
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

  it.each(["#000000", "#ffffff", "#e53935", "#1e63d6", "#2e9d46", "#ffd600", "#8e24aa", "#123456"])(
    "HSL round trip keeps %s",
    (hex) => {
      // HSL is rounded to whole numbers: allow one step per channel
      const back = hslToHex(hexToHsl(hex));
      for (const i of [1, 3, 5]) {
        expect(Math.abs(parseInt(back.slice(i, i + 2), 16) - parseInt(hex.slice(i, i + 2), 16))).toBeLessThanOrEqual(3);
      }
    },
  );

  it("picks black or white for the best contrast", () => {
    expect(readableTextOn("#ffffff")).toBe("#000000");
    expect(readableTextOn("#000000")).toBe("#ffffff");
    expect(readableTextOn("#ffd600")).toBe("#000000");
    expect(readableTextOn("#1e63d6")).toBe("#ffffff");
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
    expect(th.background).toBe(THEMES.light.background);
  });

  it("never let the text be invisible: same colour → black or white instead", () => {
    expect(withScoreColors(THEMES.dark, "#e53935", "#e53935").scoreText).toBe(readableTextOn("#e53935"));
    // "Auto" background (dark theme: black) with a black text
    expect(withScoreColors(THEMES.dark, null, "#000000").scoreText).toBe("#ffffff");
    // a white background with the dark theme's (white) text
    expect(withScoreColors(THEMES.dark, "#ffffff", null).scoreText).toBe("#000000");
    for (const bg of ["#000000", "#ffffff", "#777777", "#ffd600", "#123456"]) {
      for (const fg of ["#000000", "#ffffff", "#777777", "#ffd600", "#123456", null]) {
        const th = withScoreColors(THEMES.dark, bg, fg);
        expect(contrastRatio(th.scoreBackground, th.scoreText)).toBeGreaterThanOrEqual(MIN_SCORE_CONTRAST);
      }
    }
  });

  it("never fade the text in outdoor (no grey)", () => {
    expect(withScoreColors(THEMES.outdoor, null, "#e53935").scoreMuted).toBe("#e53935");
  });

  it("ignore broken saved colours", () => {
    expect(parseSettings(JSON.stringify({ scoreBackground: "#00F", scoreText: "nope" }))).toMatchObject({
      scoreBackground: "#0000ff",
      scoreText: null,
    });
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

  it("one swatch button per colour, no grid", async () => {
    const { getByTestId, queryAllByRole } = renderAll();
    await act(async () => {});
    expect(getByTestId("edit-scoreBackground")).toBeTruthy();
    expect(getByTestId("edit-scoreText")).toBeTruthy();
    // only the two "Auto" choices
    expect(queryAllByRole("radio")).toHaveLength(2);
  });

  it("picks a colour with the full picker; the score screens follow, and it is saved", async () => {
    const { getByTestId, getByLabelText, getByText } = renderAll();
    await act(async () => {});
    fireEvent.press(getByTestId("edit-scoreBackground"));
    fireEvent.changeText(getByLabelText("Code couleur"), "#1e63d6");
    fireEvent.press(getByTestId("color-picker-confirm"));

    expect(getByTestId("score-screen")).toHaveStyle({ backgroundColor: hslToHex(hexToHsl("#1e63d6")) });
    expect(getByText("10:00")).toHaveStyle({ color: "#fff" });
    await waitFor(async () => expect((await saved()).scoreBackground).toBe(hslToHex(hexToHsl("#1e63d6"))));
  });

  it("the sliders change the colour (live preview)", async () => {
    const { getByTestId } = renderAll();
    await act(async () => {});
    fireEvent.press(getByTestId("edit-scoreBackground"));
    const before = getByTestId("color-picker-preview").props.style;
    fireEvent(getByTestId("slider-lightness"), "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    fireEvent(getByTestId("slider-lightness"), "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    expect(getByTestId("color-picker-preview").props.style).not.toEqual(before);
  });

  it("refuses a text colour identical to the background", async () => {
    const { getByTestId, getByLabelText, getByText } = renderAll();
    await act(async () => {});
    // dark theme: black background; try a black text
    fireEvent.press(getByTestId("edit-scoreText"));
    fireEvent.changeText(getByLabelText("Code couleur"), "#000000");
    expect(getByTestId("color-picker-too-close")).toBeTruthy();
    expect(getByTestId("color-picker-confirm").props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(getByTestId("color-picker-confirm"));
    expect((await saved()).scoreText ?? null).toBeNull();
    // the score is still readable
    expect(getByText("10:00")).toHaveStyle({ color: "#fff" });
  });

  it("« Auto » goes back to the theme's colours", async () => {
    await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ scoreBackground: "#e53935" }));
    const { getByLabelText, getByTestId } = renderAll();
    await waitFor(() => expect(getByTestId("score-screen")).toHaveStyle({ backgroundColor: "#e53935" }));
    fireEvent.press(getByLabelText("Couleur de fond : Auto"));
    expect(getByTestId("score-screen")).toHaveStyle({ backgroundColor: THEMES.dark.background });
  });
});
