import { useEffect, useRef } from "react";
import { Alert, BackHandler } from "react-native";
import { useRouter } from "expo-router";
import { t } from "@/i18n";

/**
 * Android back button on a score screen: while a match is in progress, asks
 * before leaving; otherwise lets the default back behaviour run.
 * "Quitter" goes back to the home screen.
 */
export function useConfirmLeave(isMatchInProgress: boolean) {
  const router = useRouter();
  // Read at press time, so the listener doesn't need re-registering on every score change.
  const inProgressRef = useRef(isMatchInProgress);
  inProgressRef.current = isMatchInProgress;

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!inProgressRef.current) return false;
      Alert.alert(
        t("leave.title"),
        t("leave.message"),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("leave.confirm"),
            style: "destructive",
            onPress: () => {
              if (router.canGoBack()) router.back();
              else router.replace("/");
            },
          },
        ],
        { cancelable: true },
      );
      return true;
    });
    return () => sub.remove();
  }, [router]);
}
