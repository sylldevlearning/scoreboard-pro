import { useContext, useMemo } from "react";
import { StyleSheet } from "react-native";
import { AppSettingsContext, DEFAULT_SETTINGS } from "@/contexts/AppSettings";
import { MIN_SCORE_CONTRAST, contrastRatio, readableTextOn } from "@/theme/scoreColors";

export type ThemeName = "dark" | "light" | "outdoor";
/** "auto" follows the phone (dark / light); the others are a manual choice. */
export type ThemeMode = "auto" | ThemeName;
export const THEME_MODES: ThemeMode[] = ["auto", "dark", "light", "outdoor"];

export type Theme = {
  name: ThemeName;
  /** Screen background. */
  background: string;
  /** Header bands, cards, dialogs. */
  surface: string;
  /** Text fields. */
  input: string;
  /** Plain buttons. */
  control: string;
  /** Main text and icons. */
  text: string;
  /** Secondary text (hints, labels). Never grey in outdoor. */
  muted: string;
  border: string;
  /** Behind dialogs. */
  overlay: string;
  /** Very light tint for a block on the background. */
  subtle: string;
  /** Text on coloured buttons (green, red, blue): stays white. */
  onAccent: string;
  /** Outdoor: every text is drawn extra bold, surfaces get a thick black border. */
  bold: boolean;
  borderWidth: number;
  /** Status bar icons: light on a dark theme. */
  statusBar: "light" | "dark";
  /** Score screens: background, and text drawn on it (scores, clock, labels). */
  scoreBackground: string;
  scoreText: string;
  /** Secondary text on the score background. */
  scoreMuted: string;
};

type BaseTheme = Omit<Theme, "scoreBackground" | "scoreText" | "scoreMuted">;

/**
 * Adds the score screen colours to a theme: the user's choice (see
 * ScoreColorPicker) or, when null, the theme's own background and text.
 */
export function withScoreColors(base: BaseTheme, background: string | null = null, text: string | null = null): Theme {
  const scoreBackground = background ?? base.background;
  let scoreText = text ?? base.text;
  let custom = text !== null;
  // Never invisible: a text colour too close to the background (same colour,
  // or "Auto" on one side matching the other) is replaced by black or white.
  if (contrastRatio(scoreBackground, scoreText) < MIN_SCORE_CONTRAST) {
    scoreText = readableTextOn(scoreBackground);
    custom = true;
  }
  return {
    ...base,
    scoreBackground,
    scoreText,
    // A custom text colour, slightly faded; outdoor never fades (no grey).
    scoreMuted: custom ? (base.bold ? scoreText : `${scoreText}b3`) : base.muted,
  };
}

const BASE_THEMES: Record<ThemeName, BaseTheme> = {
  dark: {
    name: "dark",
    background: "#000",
    surface: "#222",
    input: "#333",
    control: "#444",
    text: "#fff",
    muted: "#aaa",
    border: "#333",
    overlay: "rgba(0,0,0,0.65)",
    subtle: "rgba(255,255,255,0.08)",
    onAccent: "#fff",
    bold: false,
    borderWidth: 0,
    statusBar: "light",
  },
  light: {
    name: "light",
    background: "#f2f3f5",
    surface: "#fff",
    input: "#e4e6ea",
    control: "#d5d8dd",
    text: "#111",
    muted: "#555",
    border: "#c8ccd2",
    overlay: "rgba(0,0,0,0.45)",
    subtle: "rgba(0,0,0,0.05)",
    onAccent: "#fff",
    bold: false,
    borderWidth: 0,
    statusBar: "dark",
  },
  // Full sun: maximum contrast. Pure white background, bright yellow surfaces,
  // thick black text and borders, no grey anywhere.
  outdoor: {
    name: "outdoor",
    background: "#fff",
    surface: "#ffe600",
    input: "#fff",
    control: "#ffe600",
    text: "#000",
    muted: "#000",
    border: "#000",
    overlay: "rgba(0,0,0,0.6)",
    subtle: "#ffe600",
    onAccent: "#fff",
    bold: true,
    borderWidth: 3,
    statusBar: "dark",
  },
};

export const THEMES: Record<ThemeName, Theme> = {
  dark: withScoreColors(BASE_THEMES.dark),
  light: withScoreColors(BASE_THEMES.light),
  outdoor: withScoreColors(BASE_THEMES.outdoor),
};

/** The theme to use for a mode; "auto" follows the phone's dark / light setting. */
export function resolveTheme(mode: ThemeMode, scheme: string | null | undefined): Theme {
  if (mode === "auto") return scheme === "light" ? THEMES.light : THEMES.dark;
  return THEMES[mode];
}

/** The current theme (dark when there is no settings provider, as in unit tests). */
export function useTheme(): Theme {
  const ctx = useContext(AppSettingsContext);
  return ctx?.theme ?? resolveTheme(DEFAULT_SETTINGS.themeMode, "dark");
}

type NamedStyles = StyleSheet.NamedStyles<any>;

/**
 * Outdoor: any text in the main or secondary colour is made extra bold, and
 * surfaces / controls / inputs get a thick black border.
 */
export function applyThemeAccents<T extends NamedStyles>(styles: T, theme: Theme): T {
  if (!theme.bold) return styles;
  const out: NamedStyles = {};
  for (const [key, style] of Object.entries(styles)) {
    const s = { ...(style as Record<string, unknown>) };
    if ([theme.text, theme.muted, theme.scoreText, theme.scoreMuted].includes(s.color as string)) s.fontWeight = "900";
    const bg = s.backgroundColor;
    if ((bg === theme.surface || bg === theme.control || bg === theme.input) && s.borderWidth === undefined) {
      s.borderWidth = theme.borderWidth;
      s.borderColor = theme.border;
    }
    out[key] = s;
  }
  return out as T;
}

/** Styles built from the current theme, rebuilt only when the theme changes. */
export function useThemedStyles<T extends NamedStyles>(make: (theme: Theme) => T): T {
  const theme = useTheme();
  return useMemo(() => StyleSheet.create(applyThemeAccents(make(theme), theme)), [make, theme]);
}
