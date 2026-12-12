import React from "react";
import { Text } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import { THEMES, applyThemeAccents, resolveTheme, useTheme } from "@/theme";
import { AppSettingsProvider, DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, parseSettings } from "@/contexts/AppSettings";
import ThemeSelector from "@/components/ThemeSelector";

const GREYS = /^#(?:([0-9a-f])\1\1|([0-9a-f]{2})\2\2)$/i;

describe("themes", () => {
  it("defaults to dark", () => {
    expect(DEFAULT_SETTINGS.themeMode).toBe("dark");
  });

  it("auto follows the phone", () => {
    expect(resolveTheme("auto", "light").name).toBe("light");
    expect(resolveTheme("auto", "dark").name).toBe("dark");
    expect(resolveTheme("auto", null).name).toBe("dark");
    expect(resolveTheme("outdoor", "dark").name).toBe("outdoor");
  });

  it("outdoor has no grey: only black, white and yellow", () => {
    const { name, overlay, onAccent, bold, borderWidth, statusBar, ...colors } = THEMES.outdoor;
    for (const value of Object.values(colors)) {
      const isGrey = GREYS.test(value as string) && !/^#(000|fff|000000|ffffff)$/i.test(value as string);
      expect([value, isGrey]).toEqual([value, false]);
    }
    expect(THEMES.outdoor.background).toBe("#fff");
    expect(THEMES.outdoor.text).toBe("#000");
    expect(THEMES.outdoor.surface).toBe("#ffe600");
  });

  it("outdoor makes text extra bold and outlines surfaces", () => {
    const o = THEMES.outdoor;
    const styles = applyThemeAccents({ a: { color: o.text }, b: { backgroundColor: o.surface }, c: { color: "#e74c3c" } }, o);
    expect(styles.a).toMatchObject({ fontWeight: "900" });
    expect(styles.b).toMatchObject({ borderWidth: 3, borderColor: "#000" });
    expect(styles.c).not.toHaveProperty("fontWeight");
    // other themes are left as they are
    const same = { a: { color: "#fff" } };
    expect(applyThemeAccents(same, THEMES.dark)).toBe(same);
  });
});

describe("parseSettings", () => {
  it("falls back to the defaults on missing or broken data", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("{oops")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings(JSON.stringify({ themeMode: "pink" }))).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings(JSON.stringify({ themeMode: 3 }))).toEqual(DEFAULT_SETTINGS);
  });

  it("reads a saved choice", () => {
    expect(parseSettings(JSON.stringify({ themeMode: "outdoor" })).themeMode).toBe("outdoor");
  });
});

function ThemeName() {
  return <Text testID="theme">{useTheme().name}</Text>;
}

describe("<ThemeSelector>", () => {
  beforeEach(() => AsyncStorage.clear());

  it("changes the theme of the whole app and saves it", async () => {
    const { getByLabelText, getByTestId } = render(
      <AppSettingsProvider>
        <ThemeName />
        <ThemeSelector />
      </AppSettingsProvider>,
    );
    expect(getByTestId("theme")).toHaveTextContent("dark");

    fireEvent.press(getByLabelText("Plein soleil"));
    expect(getByTestId("theme")).toHaveTextContent("outdoor");
    await waitFor(async () =>
      expect(JSON.parse((await AsyncStorage.getItem(SETTINGS_STORAGE_KEY)) ?? "{}").themeMode).toBe("outdoor"),
    );
  });

  it("restores the saved theme on launch", async () => {
    await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ themeMode: "light" }));
    const { getByTestId } = render(
      <AppSettingsProvider>
        <ThemeName />
      </AppSettingsProvider>,
    );
    await waitFor(() => expect(getByTestId("theme")).toHaveTextContent("light"));
    await act(async () => {});
  });
});
