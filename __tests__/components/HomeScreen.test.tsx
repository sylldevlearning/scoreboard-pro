import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import HomeScreen from "@/app/index";
import { usePrivacyOptions } from "@/hooks/usePrivacyOptions";

jest.mock("@/hooks/usePrivacyOptions", () => ({
  usePrivacyOptions: jest.fn(() => ({ isRequired: false, show: jest.fn() })),
}));

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush }),
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock("expo-linear-gradient", () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => children,
}));

describe("<HomeScreen>", () => {
  beforeEach(() => { mockPush.mockClear(); });

  const sports = [
    "Volleyball",
    "Hockey",
    "Tennis",
    "Rugby",
    "Football",
    "Basketball",
    "Cricket",
    "Baseball",
  ];

  it("renders all 8 sports", () => {
    const { getByText } = render(<HomeScreen />);
    sports.forEach((sport) => {
      expect(getByText(sport)).toBeTruthy();
    });
  });

  it("tapping Volleyball navigates to /volleyball/score", () => {
    const { getByText } = render(<HomeScreen />);
    fireEvent.press(getByText("Volleyball"));
    expect(mockPush).toHaveBeenCalledWith("/volleyball/score");
  });

  it("tapping Football navigates to /football/score", () => {
    const { getByText } = render(<HomeScreen />);
    fireEvent.press(getByText("Football"));
    expect(mockPush).toHaveBeenCalledWith("/football/score");
  });

  it("tapping Hockey navigates to /hockey/score", () => {
    const { getByText } = render(<HomeScreen />);
    fireEvent.press(getByText("Hockey"));
    expect(mockPush).toHaveBeenCalledWith("/hockey/score");
  });

  it("tapping Tennis navigates to /tennis/score", () => {
    const { getByText } = render(<HomeScreen />);
    fireEvent.press(getByText("Tennis"));
    expect(mockPush).toHaveBeenCalledWith("/tennis/score");
  });

  it("displays the Scoreboard title", () => {
    const { getByText } = render(<HomeScreen />);
    expect(getByText("🏆 Scoreboard")).toBeTruthy();
  });

  it("hides the privacy settings button where it isn't required", () => {
    const { queryByText } = render(<HomeScreen />);
    expect(queryByText(/confidentialité/)).toBeNull();
  });

  it("shows the privacy settings button where required and opens the form", () => {
    const show = jest.fn();
    (usePrivacyOptions as jest.Mock).mockReturnValueOnce({ isRequired: true, show });
    const { getByText } = render(<HomeScreen />);
    fireEvent.press(getByText(/Paramètres de confidentialité/));
    expect(show).toHaveBeenCalled();
  });
});
