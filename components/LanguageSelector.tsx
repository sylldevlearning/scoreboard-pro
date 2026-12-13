import { View, Text, Pressable, StyleSheet } from "react-native";
import { useAppSettings, type LanguageChoice } from "@/contexts/AppSettings";
import { useThemedStyles, type Theme } from "@/theme";
import { SUPPORTED_LANGUAGES, t } from "@/i18n";

/** Each language in its own language, so anyone can find theirs. */
export const LANGUAGE_NAMES = {
  fr: "Français",
  en: "English",
  es: "Español",
  "pt-BR": "Português (Brasil)",
  it: "Italiano",
  de: "Deutsch",
  pl: "Polski",
  tr: "Türkçe",
  ru: "Русский",
  ja: "日本語",
  "zh-CN": "简体中文",
} as const;

const ORDER = ["fr", "en", "es", "pt-BR", "it", "de", "pl", "tr", "ru", "ja", "zh-CN"] as const;

/**
 * App language: "Auto" (the phone's) then the 11 translations. Saved with
 * the settings and applied at once, without restarting the app.
 */
export default function LanguageSelector() {
  const styles = useThemedStyles(makeStyles);
  const { settings, update } = useAppSettings();
  const choices: LanguageChoice[] = ["auto", ...ORDER.filter((l) => SUPPORTED_LANGUAGES.includes(l))];

  return (
    <View style={styles.block} accessibilityRole="radiogroup" accessibilityLabel={t("language.title")}>
      <Text style={styles.label}>{t("language.title")}</Text>
      <View style={styles.row}>
        {choices.map((choice) => {
          const on = settings.language === choice;
          return (
            <Pressable
              key={choice}
              onPress={() => update({ language: choice })}
              style={[styles.chip, on && styles.chipOn]}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              testID={`language-${choice}`}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>
                {choice === "auto" ? t("language.auto") : LANGUAGE_NAMES[choice]}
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
    block: { marginVertical: 8, gap: 6 },
    label: { color: c.text, fontSize: 16 },
    row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: { minHeight: 40, paddingHorizontal: 12, borderRadius: 20, justifyContent: "center", backgroundColor: c.control, borderWidth: 2, borderColor: "transparent" },
    chipOn: { borderColor: c.text },
    chipText: { color: c.text, fontSize: 14 },
    chipTextOn: { fontWeight: "bold" },
  });
