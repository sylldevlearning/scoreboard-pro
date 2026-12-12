import React from "react";
import { render, waitFor } from "@testing-library/react-native";
import RootLayout from "@/app/_layout";

let mockPathname = "/";
jest.mock("expo-router", () => ({
  usePathname: () => mockPathname,
  Slot: () => null,
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) }),
}));

jest.mock("react-native-google-mobile-ads", () => {
  const { Text: MockText } = require("react-native");
  return {
    __esModule: true,
    default: () => ({ initialize: jest.fn().mockResolvedValue(undefined) }),
    BannerAd: () => <MockText>AD_BANNER</MockText>,
    BannerAdSize: { BANNER: "BANNER", ANCHORED_ADAPTIVE_BANNER: "ADAPTIVE" },
    TestIds: { BANNER: "test-banner" },
    AdsConsent: {
      gatherConsent: jest.fn().mockResolvedValue({}),
      getConsentInfo: jest.fn().mockResolvedValue({ canRequestAds: true }),
    },
  };
});

describe("<RootLayout> ad banner", () => {
  it("is shown on the home screen", async () => {
    mockPathname = "/";
    const { findByText } = render(<RootLayout />);
    expect(await findByText("AD_BANNER")).toBeTruthy();
  });

  it.each(["/football/score", "/volleyball/score", "/tennis/score", "/baseball/score"])(
    "is not shown on %s",
    async (path) => {
      mockPathname = path;
      const { queryByText } = render(<RootLayout />);
      // Let the consent / init chain settle: the banner would be up by then.
      await waitFor(() => new Promise((r) => setTimeout(r, 0)));
      expect(queryByText("AD_BANNER")).toBeNull();
    },
  );
});


describe("<RootLayout> orientation", () => {
  const ScreenOrientation = require("expo-screen-orientation");

  beforeEach(() => (ScreenOrientation.lockAsync as jest.Mock).mockClear());

  it("score screens follow the phone by default", async () => {
    mockPathname = "/football/score";
    render(<RootLayout />);
    await waitFor(() => expect(ScreenOrientation.lockAsync).toHaveBeenCalledWith("ALL"));
  });

  it("the home screen stays in portrait", async () => {
    mockPathname = "/";
    render(<RootLayout />);
    await waitFor(() => expect(ScreenOrientation.lockAsync).toHaveBeenCalledWith("PORTRAIT_UP"));
  });
});
