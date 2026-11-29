import { renderHook, act, waitFor } from "@testing-library/react-native";
import { AdsConsent } from "react-native-google-mobile-ads";
import { usePrivacyOptions, PRIVACY_RETRY_MS } from "@/hooks/usePrivacyOptions";

const mockGetConsentInfo = AdsConsent.getConsentInfo as jest.Mock;

describe("usePrivacyOptions", () => {
  beforeEach(() => {
    (AdsConsent as any).showPrivacyOptionsForm = jest.fn().mockResolvedValue({});
  });
  afterEach(() => {
    mockGetConsentInfo.mockReset();
    mockGetConsentInfo.mockResolvedValue({ canRequestAds: true });
    jest.useRealTimers();
  });

  it("is required where UMP asks for a privacy options entry point (EEA)", async () => {
    mockGetConsentInfo.mockResolvedValue({ privacyOptionsRequirementStatus: "REQUIRED" });
    const { result } = renderHook(() => usePrivacyOptions());
    await waitFor(() => expect(result.current.isRequired).toBe(true));
  });

  it("is not required outside the EEA", async () => {
    mockGetConsentInfo.mockResolvedValue({ privacyOptionsRequirementStatus: "NOT_REQUIRED" });
    const { result } = renderHook(() => usePrivacyOptions());
    await waitFor(() => expect(mockGetConsentInfo).toHaveBeenCalled());
    expect(result.current.isRequired).toBe(false);
  });

  it("checks again while the consent info is still UNKNOWN", async () => {
    jest.useFakeTimers();
    mockGetConsentInfo
      .mockResolvedValueOnce({ privacyOptionsRequirementStatus: "UNKNOWN" })
      .mockResolvedValue({ privacyOptionsRequirementStatus: "REQUIRED" });
    const { result } = renderHook(() => usePrivacyOptions());
    await act(async () => {});
    expect(result.current.isRequired).toBe(false);
    await act(async () => { jest.advanceTimersByTime(PRIVACY_RETRY_MS); });
    expect(result.current.isRequired).toBe(true);
  });

  it("show() opens Google's privacy options form", async () => {
    mockGetConsentInfo.mockResolvedValue({ privacyOptionsRequirementStatus: "REQUIRED" });
    const { result } = renderHook(() => usePrivacyOptions());
    await act(async () => { await result.current.show(); });
    expect(AdsConsent.showPrivacyOptionsForm).toHaveBeenCalledTimes(1);
  });

  it("show() doesn't throw when the form can't be shown", async () => {
    (AdsConsent as any).showPrivacyOptionsForm = jest.fn().mockRejectedValue(new Error("no form"));
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    const { result } = renderHook(() => usePrivacyOptions());
    await act(async () => { await result.current.show(); });
    warn.mockRestore();
  });
});
