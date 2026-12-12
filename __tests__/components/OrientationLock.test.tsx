import React from "react";
import { useWindowDimensions } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ScreenOrientation from "expo-screen-orientation";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import OrientationLockButton from "@/components/OrientationLockButton";
import { AppSettingsProvider, SETTINGS_STORAGE_KEY } from "@/contexts/AppSettings";
import { orientationLockFor } from "@/utils/orientation";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: jest.fn(() => ({ width: 852, height: 393, scale: 1, fontScale: 1 })),
}));

const { OrientationLock } = ScreenOrientation;
const saved = async () => JSON.parse((await AsyncStorage.getItem(SETTINGS_STORAGE_KEY)) ?? "{}");

describe("orientationLockFor", () => {
  it("keeps the home screen in portrait", () => {
    expect(orientationLockFor("/", "auto")).toBe(OrientationLock.PORTRAIT_UP);
    expect(orientationLockFor("/", "landscape")).toBe(OrientationLock.PORTRAIT_UP);
  });

  it("score screens follow the phone by default", () => {
    expect(orientationLockFor("/football/score", "auto")).toBe(OrientationLock.ALL);
  });

  it("locked in landscape: sensor landscape, so the 180° flip still works", () => {
    expect(orientationLockFor("/tennis/score", "landscape")).toBe(OrientationLock.LANDSCAPE);
  });

  it("locked in portrait: upright portrait", () => {
    expect(orientationLockFor("/tennis/score", "portrait")).toBe(OrientationLock.PORTRAIT_UP);
  });
});

describe("<OrientationLockButton>", () => {
  beforeEach(() => AsyncStorage.clear());

  const renderButton = () =>
    render(
      <AppSettingsProvider>
        <OrientationLockButton />
      </AppSettingsProvider>,
    );

  it("locks the orientation shown (landscape) then unlocks, and saves it", async () => {
    const { getByTestId } = renderButton();
    await act(async () => {});
    const button = getByTestId("orientation-lock");
    expect(button.props.accessibilityLabel).toBe("Verrouiller l'orientation");

    fireEvent.press(button);
    await waitFor(async () => expect((await saved()).orientationLock).toBe("landscape"));
    expect(getByTestId("orientation-lock").props.accessibilityLabel).toBe("Déverrouiller l'orientation");

    fireEvent.press(getByTestId("orientation-lock"));
    await waitFor(async () => expect((await saved()).orientationLock).toBe("auto"));
  });

  it("locks in portrait when the phone is upright", async () => {
    (useWindowDimensions as jest.Mock).mockReturnValue({ width: 393, height: 852, scale: 1, fontScale: 1 });
    const { getByTestId } = renderButton();
    await act(async () => {});
    fireEvent.press(getByTestId("orientation-lock"));
    await waitFor(async () => expect((await saved()).orientationLock).toBe("portrait"));
  });
});
