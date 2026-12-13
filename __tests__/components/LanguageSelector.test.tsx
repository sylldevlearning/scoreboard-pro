import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { render, fireEvent, act, waitFor } from "@testing-library/react-native";
import LanguageSelector, { LANGUAGE_NAMES } from "@/components/LanguageSelector";
import { AppSettingsProvider, SETTINGS_STORAGE_KEY, parseSettings, DEFAULT_SETTINGS } from "@/contexts/AppSettings";
import HomeScreen from "@/app/index";
import { language } from "@/i18n";

jest.mock("@/hooks/usePrivacyOptions", () => ({ usePrivacyOptions: () => ({ isRequired: false, show: jest.fn() }) }));

const saved = async () => JSON.parse((await AsyncStorage.getItem(SETTINGS_STORAGE_KEY)) ?? "{}");

describe("<LanguageSelector>", () => {
  beforeEach(() => AsyncStorage.clear());
  afterEach(async () => {
    // back to the phone language (French in the tests) for the other suites
    const { setLanguage } = require("@/i18n");
    setLanguage("auto");
  });

  it("offers Auto first, then the 11 languages in their own language", async () => {
    const { getAllByRole, getByText } = render(
      <AppSettingsProvider>
        <LanguageSelector />
      </AppSettingsProvider>,
    );
    await act(async () => {});
    const radios = getAllByRole("radio");
    expect(radios).toHaveLength(12);
    expect(radios[0]).toHaveTextContent("Auto (langue du téléphone)");
    expect(radios[0]).toBeChecked();
    for (const name of ["Deutsch", "日本語", "Español", "简体中文", "Русский", "Português (Brasil)"]) {
      expect(getByText(name)).toBeTruthy();
    }
    expect(Object.keys(LANGUAGE_NAMES)).toHaveLength(11);
  });

  it("switches the texts at once and saves the choice", async () => {
    const { getByTestId, getByText } = render(
      <AppSettingsProvider>
        <HomeScreen />
        <LanguageSelector />
      </AppSettingsProvider>,
    );
    await act(async () => {});
    expect(getByText("Langue")).toBeTruthy();

    fireEvent.press(getByTestId("language-de"));
    expect(language()).toBe("de");
    expect(getByText("Sprache")).toBeTruthy();
    expect(getByTestId("language-de")).toBeChecked();
    await waitFor(async () => expect((await saved()).language).toBe("de"));

    fireEvent.press(getByTestId("language-auto"));
    expect(language()).toBe("fr");
    expect(getByText("Langue")).toBeTruthy();
  });

  it("applies a saved language at launch, and ignores a broken one", async () => {
    await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ language: "ja" }));
    const { findByText } = render(
      <AppSettingsProvider>
        <LanguageSelector />
      </AppSettingsProvider>,
    );
    expect(await findByText("言語")).toBeTruthy();
    expect(parseSettings(JSON.stringify({ language: "xx" })).language).toBe("auto");
  });
});

describe("first launch", () => {
  it("is in dark mode when nothing is saved", () => {
    expect(parseSettings(null).themeMode).toBe("dark");
    expect(DEFAULT_SETTINGS.themeMode).toBe("dark");
  });
});

describe("home screen", () => {
  it("orders the sports for the phone's country (France here)", async () => {
    const { getAllByTestId } = render(
      <AppSettingsProvider>
        <HomeScreen />
      </AppSettingsProvider>,
    );
    await act(async () => {});
    const keys = getAllByTestId(/^sport-/).map((n) => n.props.testID.replace("sport-", ""));
    expect(keys).toEqual(["football", "basketball", "rugby", "volleyball", "tennis", "hockey", "cricket", "baseball"]);
  });
});
