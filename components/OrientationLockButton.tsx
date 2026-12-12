import { TouchableOpacity, StyleSheet, useWindowDimensions } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useAppSettings } from "@/contexts/AppSettings";
import { useTheme } from "@/theme";
import { t } from "@/i18n";

/**
 * Padlock next to the ☰ menu. Open (default): the score screen follows the
 * phone. A tap locks the orientation shown right now (landscape or portrait);
 * another tap unlocks it. The choice is saved.
 */
export default function OrientationLockButton({ size = 26 }: { size?: number }) {
  const theme = useTheme();
  const { settings, update } = useAppSettings();
  const { width, height } = useWindowDimensions();
  const locked = settings.orientationLock !== "auto";

  const toggle = () =>
    update({ orientationLock: locked ? "auto" : width > height ? "landscape" : "portrait" });

  return (
    <TouchableOpacity
      style={styles.btn}
      onPress={toggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: locked }}
      accessibilityLabel={t(locked ? "orientation.unlock" : "orientation.lock")}
      testID="orientation-lock"
    >
      <MaterialCommunityIcons
        name={locked ? "lock" : "lock-open-variant-outline"}
        size={size}
        color={locked ? (theme.name === "dark" ? "#ffd54f" : theme.text) : theme.muted}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
});
