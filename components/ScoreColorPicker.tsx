import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { useAppSettings } from "@/contexts/AppSettings";
import { useThemedStyles, type Theme } from "@/theme";
import {
  MIN_SCORE_CONTRAST,
  SCORE_COLORS,
  SCORE_COLOR_KEYS,
  contrastRatio,
  normalizeHexColor,
} from "@/theme/scoreColors";
import { t } from "@/i18n";

type Target = "scoreBackground" | "scoreText";

/**
 * Background and text colours of the score screens, the same for every
 * sport: a palette, "Auto" (the theme's colours) and a custom #hex colour,
 * with a live preview. Saved with the app settings.
 */
export default function ScoreColorPicker() {
  const styles = useThemedStyles(makeStyles);
  const { theme } = useAppSettings();
  const lowContrast = contrastRatio(theme.scoreBackground, theme.scoreText) < MIN_SCORE_CONTRAST;

  return (
    <View style={styles.block}>
      {/* Live preview: a tiny score screen in the chosen colours. */}
      <View
        style={[styles.preview, { backgroundColor: theme.scoreBackground }]}
        accessibilityLabel={t("scoreColors.preview")}
        testID="score-colors-preview"
      >
        <Text style={[styles.previewClock, { color: theme.scoreText }]}>45:00</Text>
        <Text style={[styles.previewScore, { color: theme.scoreText }]}>12 – 8</Text>
        <Text style={[styles.previewLabel, { color: theme.scoreMuted }]}>
          {t("common.teamA")} · {t("common.teamB")}
        </Text>
      </View>
      {lowContrast && <Text style={styles.warning} testID="score-colors-warning">⚠️ {t("scoreColors.lowContrast")}</Text>}

      <ColorRow target="scoreBackground" label={t("scoreColors.background")} />
      <ColorRow target="scoreText" label={t("scoreColors.text")} />
    </View>
  );
}

function ColorRow({ target, label }: { target: Target; label: string }) {
  const styles = useThemedStyles(makeStyles);
  const { settings, update } = useAppSettings();
  const value = settings[target];
  const isCustom = value !== null && !Object.values(SCORE_COLORS).includes(value as never);
  const [draft, setDraft] = useState(isCustom ? value ?? "" : "");

  useEffect(() => {
    if (isCustom && value) setDraft(value);
  }, [isCustom, value]);

  const set = (color: string | null) => update({ [target]: color });

  const onDraft = (text: string) => {
    setDraft(text);
    const hex = normalizeHexColor(text);
    if (hex && hex.length === 7 && text.replace("#", "").length === 6) set(hex);
  };

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.circles} accessibilityRole="radiogroup">
        <Pressable
          onPress={() => set(null)}
          style={[styles.auto, value === null && styles.autoSelected]}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === null }}
          accessibilityLabel={`${label} : ${t("scoreColors.auto")}`}
        >
          <Text style={[styles.autoText, value === null && styles.autoTextSelected]}>{t("scoreColors.auto")}</Text>
        </Pressable>
        {SCORE_COLOR_KEYS.map((key) => {
          const hex = SCORE_COLORS[key];
          const selected = value === hex;
          return (
            <Pressable
              key={key}
              onPress={() => set(hex)}
              style={styles.hit}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${label} : ${t(`colors.${key}`)}`}
            >
              <View style={[styles.circle, { backgroundColor: hex }, selected && styles.selected]}>
                {selected && <Text style={[styles.check, { color: contrastRatio(hex, "#000000") > 7 ? "#000" : "#fff" }]}>✓</Text>}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.customRow}>
        <Text style={styles.customLabel}>{t("scoreColors.custom")}</Text>
        <TextInput
          value={draft}
          onChangeText={onDraft}
          placeholder="#1a2b3c"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={7}
          style={[styles.customInput, isCustom && styles.customInputSelected]}
          accessibilityLabel={`${label} : ${t("scoreColors.custom")}`}
        />
        {isCustom && value ? <View style={[styles.swatch, { backgroundColor: value }]} /> : null}
      </View>
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    block: { marginVertical: 8, gap: 8 },
    preview: {
      borderRadius: 10,
      paddingVertical: 10,
      alignItems: "center",
      borderWidth: c.bold ? c.borderWidth : 1,
      borderColor: c.border,
    },
    previewClock: { fontSize: 30, fontWeight: "900", fontVariant: ["tabular-nums"] },
    previewScore: { fontSize: 24, fontWeight: "bold", fontVariant: ["tabular-nums"] },
    previewLabel: { fontSize: 12 },
    warning: { color: c.text, fontSize: 13, textAlign: "center" },
    row: { gap: 2 },
    label: { color: c.muted, fontSize: 14, textAlign: "center" },
    circles: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center" },
    auto: {
      minHeight: 34,
      paddingHorizontal: 10,
      marginHorizontal: 4,
      borderRadius: 17,
      justifyContent: "center",
      backgroundColor: c.control,
      borderWidth: 2,
      borderColor: "transparent",
    },
    autoSelected: { borderColor: c.text },
    autoText: { color: c.text, fontSize: 13 },
    autoTextSelected: { fontWeight: "bold" },
    // 44 dp touch target around a 30 dp circle
    hit: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
    circle: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.name === "dark" ? "#666" : "#000",
    },
    selected: { width: 38, height: 38, borderRadius: 19, borderWidth: 3, borderColor: c.text },
    check: { fontSize: 18, fontWeight: "900" },
    customRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
    customLabel: { color: c.muted, fontSize: 13 },
    customInput: {
      minWidth: 110,
      minHeight: 40,
      paddingHorizontal: 10,
      borderRadius: 6,
      backgroundColor: c.input,
      color: c.text,
      fontVariant: ["tabular-nums"],
      borderWidth: 2,
      borderColor: "transparent",
    },
    customInputSelected: { borderColor: c.text },
    swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: c.border },
  });
