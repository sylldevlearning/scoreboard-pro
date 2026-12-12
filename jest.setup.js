// Mock AsyncStorage
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

// Mock expo-localization: the tests run as on a French phone (the app's
// original language, which the existing assertions use).
jest.mock("expo-localization", () => ({
  getLocales: jest.fn(() => [
    { languageCode: "fr", languageTag: "fr-FR", regionCode: "FR", languageScriptCode: null },
  ]),
}));

// Mock expo-audio
jest.mock("expo-audio", () => ({
  useAudioPlayer: jest.fn(() => ({
    play: jest.fn(),
    seekTo: jest.fn().mockResolvedValue(undefined),
    remove: jest.fn(),
  })),
}));

// Mock expo-router
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) }),
  useLocalSearchParams: () => ({}),
  Link: ({ children }) => children,
}));

// Mock expo-screen-orientation
jest.mock("expo-screen-orientation", () => ({
  lockAsync: jest.fn(() => Promise.resolve()),
  unlockAsync: jest.fn(() => Promise.resolve()),
  getOrientationAsync: jest.fn(() => Promise.resolve(3)),
  addOrientationChangeListener: jest.fn(() => ({ remove: jest.fn() })),
  Orientation: { UNKNOWN: 0, PORTRAIT_UP: 1, PORTRAIT_DOWN: 2, LANDSCAPE_LEFT: 3, LANDSCAPE_RIGHT: 4 },
  OrientationLock: { DEFAULT: "DEFAULT", ALL: "ALL", LANDSCAPE: "LANDSCAPE", PORTRAIT: "PORTRAIT", PORTRAIT_UP: "PORTRAIT_UP" },
}));

// Mock react-native-google-mobile-ads
jest.mock("react-native-google-mobile-ads", () => ({
  BannerAd: () => null,
  BannerAdSize: { BANNER: "BANNER" },
  TestIds: { BANNER: "ca-app-pub-test" },
  MobileAds: () => ({ initialize: jest.fn() }),
  AdsConsent: {
    gatherConsent: jest.fn().mockResolvedValue({}),
    getConsentInfo: jest.fn().mockResolvedValue({ canRequestAds: true }),
  },
}));

// jest-expo's AppState mock returns undefined from addEventListener; the real
// one returns a subscription with remove().
const { AppState } = require("react-native");
AppState.addEventListener = jest.fn(() => ({ remove: jest.fn() }));

// Silence act() warnings from async timers in hooks tests
global.console.error = jest.fn((msg) => {
  if (typeof msg === "string" && msg.includes("act(")) return;
  // eslint-disable-next-line no-console
  console.warn(msg);
});
