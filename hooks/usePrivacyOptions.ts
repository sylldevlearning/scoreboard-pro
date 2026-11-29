import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

// Same as in app/_layout.tsx: the ads module only exists in a native build
// (not in Expo Go / web), so it is loaded dynamically.
let AdsConsent: any = null;
try {
  AdsConsent = require("react-native-google-mobile-ads").AdsConsent;
} catch {}

/** The consent info is fetched by the root layout at launch: check again meanwhile. */
export const PRIVACY_RETRY_MS = 2000;
const MAX_RETRIES = 5;

/**
 * GDPR: users who gave (or refused) consent through Google's UMP form must be
 * able to change their choice later. `isRequired` is true only when UMP says
 * a privacy options entry point is required (EEA, UK...); elsewhere the
 * button is not shown.
 */
export function usePrivacyOptions(): { isRequired: boolean; show: () => Promise<void> } {
  const [isRequired, setIsRequired] = useState(false);

  useEffect(() => {
    if (!AdsConsent) return;
    let cancelled = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let retries = 0;

    const check = async () => {
      clearTimeout(retry);
      let status: string | undefined;
      try {
        status = (await AdsConsent.getConsentInfo())?.privacyOptionsRequirementStatus;
      } catch {}
      if (cancelled) return;
      setIsRequired(status === "REQUIRED");
      // UNKNOWN until the layout's consent request has completed.
      if ((status === undefined || status === "UNKNOWN") && retries < MAX_RETRIES) {
        retries++;
        retry = setTimeout(check, PRIVACY_RETRY_MS);
      }
    };

    check();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => {
      cancelled = true;
      clearTimeout(retry);
      sub.remove();
    };
  }, []);

  const show = useCallback(async () => {
    try {
      await AdsConsent?.showPrivacyOptionsForm();
    } catch (e) {
      if (__DEV__) console.warn("Privacy options form error:", e);
    }
  }, []);

  return { isRequired, show };
}
