import React from "react";
import { Text } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ScreenOrientation from "expo-screen-orientation";
import { render, fireEvent, act } from "@testing-library/react-native";
import RotateButton from "@/components/RotateButton";
import { AppSettingsProvider, SETTINGS_STORAGE_KEY, useAppSettings } from "@/contexts/AppSettings";
import { orientationLockFor } from "@/utils/orientation";

const { OrientationLock } = ScreenOrientation;

describe("orientationLockFor", () => {
  it("keeps the home screen in upright portrait", () => {
    expect(orientationLockFor("/", "landscape")).toBe(OrientationLock.PORTRAIT_UP);
    expect(orientationLockFor("/", "portrait")).toBe(OrientationLock.PORTRAIT_UP);
  });

  it("score screens in landscape: sensor landscape only (180° flip, never portrait)", () => {
    expect(orientationLockFor("/football/score", "landscape")).toBe(OrientationLock.LANDSCAPE);
  });

  it("score screens in portrait: upright portrait only (no 180° flip)", () => {
    expect(orientationLockFor("/tennis/score", "portrait")).toBe(OrientationLock.PORTRAIT_UP);
  });
});

function Mode() {
  return <Text testID="mode">{useAppSettings().scoreOrientation}</Text>;
}

describe("<RotateButton>", () => {
  beforeEach(() => AsyncStorage.clear());

  it("starts in landscape; 🔄 switches to portrait and back", async () => {
    const { getByTestId } = render(
      <AppSettingsProvider>
        <Mode />
        <RotateButton />
      </AppSettingsProvider>,
    );
    await act(async () => {});
    expect(getByTestId("mode")).toHaveTextContent("landscape");
    expect(getByTestId("rotate-button").props.accessibilityLabel).toBe("Passer en portrait");

    fireEvent.press(getByTestId("rotate-button"));
    expect(getByTestId("mode")).toHaveTextContent("portrait");
    expect(getByTestId("rotate-button").props.accessibilityLabel).toBe("Passer en paysage");

    fireEvent.press(getByTestId("rotate-button"));
    expect(getByTestId("mode")).toHaveTextContent("landscape");
  });

  it("the app always opens the scores in landscape (choice not saved)", async () => {
    const first = render(
      <AppSettingsProvider>
        <Mode />
        <RotateButton />
      </AppSettingsProvider>,
    );
    await act(async () => {});
    fireEvent.press(first.getByTestId("rotate-button"));
    first.unmount();

    const second = render(
      <AppSettingsProvider>
        <Mode />
      </AppSettingsProvider>,
    );
    await act(async () => {});
    expect(second.getByTestId("mode")).toHaveTextContent("landscape");
    expect(await AsyncStorage.getItem(SETTINGS_STORAGE_KEY)).toBeNull();
  });
});
