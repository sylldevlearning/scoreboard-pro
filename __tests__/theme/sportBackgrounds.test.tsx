import React from "react";
import { Text } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { render, waitFor, act } from "@testing-library/react-native";
import { SPORT_GRADIENTS, sportGradient, type Sport } from "@/theme/sportBackgrounds";
import { THEMES } from "@/theme";
import ScoreScreen from "@/components/ScoreScreen";
import { AppSettingsProvider, SETTINGS_STORAGE_KEY } from "@/contexts/AppSettings";

/** WCAG relative luminance / contrast ratio. */
const luminance = (hex: string) => {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((x) => x + x).join("") : h;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

const SPORTS = Object.keys(SPORT_GRADIENTS) as Sport[];

describe("sport backgrounds", () => {
  it("has one for each of the 8 sports", () => {
    expect(SPORTS.sort()).toEqual(["baseball", "basketball", "cricket", "football", "hockey", "rugby", "tennis", "volleyball"]);
  });

  describe.each(SPORTS)("%s", (sport) => {
    it.each(["dark", "light"] as const)("keeps the text very readable in the %s theme", (theme) => {
      for (const stop of SPORT_GRADIENTS[sport][theme]) {
        // AAA contrast (7:1) for the main text, on every colour of the gradient
        expect([stop, contrast(stop, THEMES[theme].text) >= 7]).toEqual([stop, true]);
      }
    });

    it("has none in the outdoor theme (pure white background)", () => {
      expect(sportGradient(sport, "outdoor")).toBeNull();
    });
  });
});

describe("<ScoreScreen> background", () => {
  beforeEach(() => AsyncStorage.clear());

  const screen = () => (
    <AppSettingsProvider>
      <ScoreScreen sport="football">
        <Text>content</Text>
      </ScoreScreen>
    </AppSettingsProvider>
  );

  it("draws the sport gradient by default", async () => {
    const { getByTestId } = render(screen());
    await act(async () => {});
    expect(getByTestId("sport-background")).toBeTruthy();
  });

  it("can be turned off in the settings", async () => {
    await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ sportBackgrounds: false }));
    const { queryByTestId, getByText } = render(screen());
    await waitFor(() => expect(queryByTestId("sport-background")).toBeNull());
    expect(getByText("content")).toBeTruthy();
  });

  it("is not drawn in the outdoor theme", async () => {
    await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ themeMode: "outdoor" }));
    const { queryByTestId } = render(screen());
    await waitFor(() => expect(queryByTestId("sport-background")).toBeNull());
  });
});
