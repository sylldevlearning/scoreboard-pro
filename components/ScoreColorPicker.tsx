import { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useAppSettings } from "@/contexts/AppSettings";
import ColorPickerModal from "@/components/ColorPickerModal";
import { useThemedStyles, type Theme } from "@/theme";
import { normalizeHexColor } from "@/theme/scoreColors";
import { t } from "@/i18n";

type Target = "scoreBackground" | "scoreText";

/**
 * Score screen colours (all sports), kept compact for the menus: a live
 * preview, then one line per colour with a swatch button that opens the full
 * colour picker, and "Auto" (the theme's colours). Saved with the settings.
 */
export default function ScoreColorPicker() {
  const styles = useThemedStyles(makeStyles);
  const { settings, theme, update } = useAppSettings();
  const [editing, setEditing] = useState<Target | null>(null);

  const rows: { target: Target; label: string; color: string }[] = [
    { target: "scoreBackground", label: t("scoreColors.background"), color: theme.scoreBackground },
    { target: "scoreText", label: t("scoreColors.text"), color: theme.scoreText },
  ];

  return (
    <View style={styles.block}>
      <View style={[styles.preview, { backgroundColor: theme.scoreBackground }]} testID="score-colors-preview" accessibilityLabel={t("scoreColors.preview")}>
        <Text style={[styles.previewText, { color: theme.scoreText }]}>45:00 · 12 – 8</Text>
      </View>

      {rows.map(({ target, label, color }) => {
        const isAuto = settings[target] === null;
        return (
          <View key={target} style={styles.row}>
            <Text style={styles.label} numberOfLines={1}>{label}</Text>
            <Pressable
              onPress={() => setEditing(target)}
              style={styles.swatchBtn}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityHint={normalizeHexColor(color) ?? undefined}
              testID={`edit-${target}`}
            >
              <View style={[styles.swatch, { backgroundColor: color }]} />
            </Pressable>
            <Pressable
              onPress={() => update({ [target]: null })}
              style={[styles.auto, isAuto && styles.autoOn]}
              accessibilityRole="radio"
              accessibilityState={{ checked: isAuto }}
              accessibilityLabel={`${label} : ${t("scoreColors.auto")}`}
            >
              <Text style={[styles.autoText, isAuto && styles.autoTextOn]}>{t("scoreColors.auto")}</Text>
            </Pressable>
          </View>
        );
      })}

      <ColorPickerModal
        visible={editing !== null}
        title={editing === "scoreText" ? t("scoreColors.text") : t("scoreColors.background")}
        forText={editing === "scoreText"}
        initial={normalizeHexColor(editing === "scoreText" ? theme.scoreText : theme.scoreBackground) ?? "#000000"}
        other={normalizeHexColor(editing === "scoreText" ? theme.scoreBackground : theme.scoreText) ?? "#ffffff"}
        onCancel={() => setEditing(null)}
        onConfirm={(hex) => {
          if (editing) update({ [editing]: hex });
          setEditing(null);
        }}
      />
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    block: { marginVertical: 8, gap: 4 },
    preview: { borderRadius: 8, paddingVertical: 6, alignItems: "center", borderWidth: c.bold ? c.borderWidth : 1, borderColor: c.border },
    previewText: { fontSize: 20, fontWeight: "900", fontVariant: ["tabular-nums"] },
    row: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48 },
    label: { color: c.text, fontSize: 15, flex: 1 },
    swatchBtn: { width: 48, height: 44, alignItems: "center", justifyContent: "center" },
    swatch: { width: 36, height: 28, borderRadius: 6, borderWidth: 2, borderColor: c.text },
    auto: { minHeight: 36, paddingHorizontal: 12, borderRadius: 18, justifyContent: "center", backgroundColor: c.control, borderWidth: 2, borderColor: "transparent" },
    autoOn: { borderColor: c.text },
    autoText: { color: c.text, fontSize: 13 },
    autoTextOn: { fontWeight: "bold" },
  });
