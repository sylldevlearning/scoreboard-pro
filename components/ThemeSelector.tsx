import { View, Text, Pressable, StyleSheet } from "react-native";
import { useAppSettings } from "@/contexts/AppSettings";
import { THEME_MODES, useThemedStyles, type Theme, type ThemeMode } from "@/theme";
import { t } from "@/i18n";

const ICONS: Record<ThemeMode, string> = { auto: "🌗", dark: "🌙", light: "☀️", outdoor: "🔆" };

/** Theme choice: auto (follows the phone), dark, light, outdoor (full sun). Saved. */
export default function ThemeSelector() {
  const styles = useThemedStyles(makeStyles);
  const { settings, update } = useAppSettings();

  return (
    <View style={styles.block}>
      <Text style={styles.label}>{t("theme.title")}</Text>
      <View style={styles.row} accessibilityRole="radiogroup">
        {THEME_MODES.map((mode) => {
          const selected = settings.themeMode === mode;
          return (
            <Pressable
              key={mode}
              style={[styles.option, selected && styles.selected]}
              onPress={() => update({ themeMode: mode })}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={t(`theme.${mode}`)}
            >
              <Text style={styles.icon}>{ICONS[mode]}</Text>
              <Text style={[styles.optionText, selected && styles.selectedText]} numberOfLines={1} adjustsFontSizeToFit>
                {t(`theme.${mode}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    block: { marginVertical: 8 },
    label: { color: c.muted, fontSize: 14, marginBottom: 6, textAlign: "center" },
    row: { flexDirection: "row", gap: 6 },
    option: {
      flex: 1,
      minHeight: 56,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 8,
      paddingHorizontal: 2,
      backgroundColor: c.control,
      borderWidth: c.bold ? c.borderWidth : 2,
      borderColor: c.bold ? c.border : "transparent",
    },
    selected: { borderColor: c.bold ? c.border : "#4caf50", backgroundColor: c.bold ? "#000" : c.control },
    icon: { fontSize: 18 },
    optionText: { color: c.text, fontSize: 12 },
    selectedText: { color: c.bold ? "#fff" : c.text, fontWeight: "bold" },
  });
