import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import Onboarding from "@/components/Onboarding";
import AppSettingsModal from "@/components/AppSettingsModal";
import RootLayout from "@/app/_layout";
import { AppSettingsProvider, SETTINGS_STORAGE_KEY } from "@/contexts/AppSettings";

jest.mock("expo-router", () => ({
  usePathname: () => "/",
  Slot: () => null,
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) }),
}));

const saved = async () => JSON.parse((await AsyncStorage.getItem(SETTINGS_STORAGE_KEY)) ?? "{}");

describe("<Onboarding>", () => {
  it("walks through the 5 pages and ends with « C'est parti ! »", () => {
    const onDone = jest.fn();
    const { getByText, getByTestId } = render(<Onboarding visible onDone={onDone} />);
    // Only the current page is exposed (to screen readers and queries).
    const titles = ["Bienvenue sur Scoreboard", "Choisis ton sport", "Touche pour marquer", "Personnalise"];
    for (const title of titles) {
      expect(getByText(title)).toBeTruthy();
      expect(getByTestId("onboarding-next")).toHaveTextContent("Suivant");
      fireEvent.press(getByTestId("onboarding-next"));
    }
    expect(getByText("Tu es prêt")).toBeTruthy();
    expect(getByTestId("onboarding-next")).toHaveTextContent("C'est parti !");
    expect(onDone).not.toHaveBeenCalled();
    fireEvent.press(getByTestId("onboarding-next"));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("« Passer » is always there and closes it", () => {
    const onDone = jest.fn();
    const { getByText, getByTestId } = render(<Onboarding visible onDone={onDone} />);
    fireEvent.press(getByTestId("onboarding-next"));
    expect(getByText("Passer")).toBeTruthy();
    fireEvent.press(getByTestId("onboarding-skip"));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

describe("first launch", () => {
  beforeEach(() => AsyncStorage.clear());

  it("shows the tutorial once, then never again", async () => {
    const first = render(<RootLayout />);
    await waitFor(() => expect(first.getByTestId("onboarding-skip")).toBeTruthy());
    fireEvent.press(first.getByTestId("onboarding-skip"));
    await waitFor(async () => expect((await saved()).onboardingDone).toBe(true));
    first.unmount();

    const second = render(<RootLayout />);
    await act(async () => {});
    expect(second.queryByTestId("onboarding-skip")).toBeNull();
  });

  it("can be replayed from the app settings", async () => {
    await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ onboardingDone: true }));
    const onClose = jest.fn();
    const { getByText } = render(
      <AppSettingsProvider>
        <AppSettingsModal visible onClose={onClose} />
      </AppSettingsProvider>,
    );
    await act(async () => {});
    fireEvent.press(getByText(/Revoir le tutoriel/));
    expect(onClose).toHaveBeenCalled();
    await waitFor(async () => expect((await saved()).onboardingDone).toBe(false));
  });
});
