import { View, Text, Switch, StyleSheet } from "react-native";
import { useAppSettings } from "@/contexts/AppSettings";
import { useThemedStyles, type Theme } from "@/theme";
import { t } from "@/i18n";

/** Turns the sport background gradients on / off (saved). */
export default function BackgroundToggle() {
  const styles = useThemedStyles(makeStyles);
  const { settings, update } = useAppSettings();
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{t("settings.sportBackgrounds")}</Text>
      <Switch
        value={settings.sportBackgrounds}
        onValueChange={(v) => update({ sportBackgrounds: v })}
        accessibilityLabel={t("settings.sportBackgrounds")}
        trackColor={{ true: "#4caf50", false: undefined }}
      />
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44, gap: 12 },
    label: { color: c.text, fontSize: 15, flexShrink: 1 },
  });
