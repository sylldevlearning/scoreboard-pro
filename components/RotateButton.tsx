import { TouchableOpacity, Text, StyleSheet } from "react-native";
import { useAppSettings } from "@/contexts/AppSettings";
import { useTheme } from "@/theme";
import { t } from "@/i18n";

/**
 * 🔄 next to the ☰ menu: switches the score screen between landscape (teams
 * side by side) and portrait (teams stacked). The phone's sensor never does.
 */
export default function RotateButton() {
  const theme = useTheme();
  const { scoreOrientation, toggleScoreOrientation } = useAppSettings();
  const toPortrait = scoreOrientation === "landscape";

  return (
    <TouchableOpacity
      style={styles.btn}
      onPress={toggleScoreOrientation}
      accessibilityRole="button"
      accessibilityLabel={t(toPortrait ? "orientation.toPortrait" : "orientation.toLandscape")}
      testID="rotate-button"
    >
      <Text style={[styles.icon, { color: theme.scoreText }]}>🔄</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  icon: { fontSize: 22 },
});
