import { getLocales, type Locale } from "expo-localization";
import { I18n, type TranslateOptions } from "i18n-js";
import en from "@/locales/en.json";
import fr from "@/locales/fr.json";
import es from "@/locales/es.json";
import ptBR from "@/locales/pt-BR.json";
import it from "@/locales/it.json";
import de from "@/locales/de.json";
import pl from "@/locales/pl.json";
import tr from "@/locales/tr.json";
import ru from "@/locales/ru.json";
import ja from "@/locales/ja.json";
import zhCN from "@/locales/zh-CN.json";

/** English is the reference: every other file has exactly its keys (see __tests__/i18n). */
export const translations = {
  en, fr, es, "pt-BR": ptBR, it, de, pl, tr, ru, ja, "zh-CN": zhCN,
} as const;

export type Language = keyof typeof translations;
export const SUPPORTED_LANGUAGES = Object.keys(translations) as Language[];
export const FALLBACK_LANGUAGE: Language = "en";

type Leaves<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

/** "common.close", "hockey.period"… checked at compile time. */
export type TranslationKey = Leaves<typeof en>;

type LocaleLike = Pick<Locale, "languageCode" | "languageTag"> &
  Partial<Pick<Locale, "regionCode" | "languageScriptCode">>;

/**
 * Picks the app language from the phone's preferred languages, in order: the
 * first supported one wins, English if none is. Portuguese maps to pt-BR;
 * Chinese only in its simplified script (Traditional Chinese isn't
 * translated, so it falls through to the next preference / English).
 */
export function resolveLanguage(locales: readonly LocaleLike[]): Language {
  for (const locale of locales) {
    const code = locale.languageCode?.toLowerCase();
    if (!code) continue;
    if (code === "pt") return "pt-BR";
    if (code === "zh") {
      const tag = locale.languageTag.toLowerCase();
      const script = locale.languageScriptCode?.toLowerCase();
      const region = locale.regionCode?.toUpperCase();
      const traditional =
        script === "hant" || tag.includes("hant") ||
        (!script && (region === "TW" || region === "HK" || region === "MO"));
      if (!traditional) return "zh-CN";
      continue;
    }
    if ((SUPPORTED_LANGUAGES as string[]).includes(code)) return code as Language;
  }
  return FALLBACK_LANGUAGE;
}

function detectLanguage(): Language {
  try {
    return resolveLanguage(getLocales());
  } catch {
    return FALLBACK_LANGUAGE;
  }
}

const i18n = new I18n(translations);
i18n.defaultLocale = FALLBACK_LANGUAGE;
// A key missing in a language shows the English text rather than "[missing …]".
i18n.enableFallback = true;
// The phone's language at launch; the settings can then choose another one
// (setLanguage), applied at once.
i18n.locale = detectLanguage();

/** "auto" (the phone's language) or one of the translations. */
export type LanguageChoice = "auto" | Language;

export function isLanguageChoice(value: unknown): value is LanguageChoice {
  return value === "auto" || (SUPPORTED_LANGUAGES as unknown[]).includes(value);
}

/** Switches the texts to `choice` (the phone's language for "auto"). */
export function setLanguage(choice: LanguageChoice): void {
  i18n.locale = choice === "auto" ? detectLanguage() : choice;
}

export const language = (): Language => i18n.locale as Language;

/** Translated text for the phone's language; `%{name}` placeholders come from `params`. */
export function t(key: TranslationKey, params?: TranslateOptions): string {
  return i18n.t(key, params);
}
