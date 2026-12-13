import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { resolveTheme, withScoreColors, type Theme, type ThemeMode } from "@/theme";
import { normalizeHexColor } from "@/theme/scoreColors";

/** App-wide preferences, saved on the phone. */
export type AppSettings = {
  themeMode: ThemeMode;
  /** Score screens background colour (#rrggbb), all sports; null = the theme's. */
  scoreBackground: string | null;
  /** Score screens text colour (#rrggbb): scores, clock, labels; null = the theme's. */
  scoreText: string | null;
  /** The first-launch tutorial was seen (or skipped). */
  onboardingDone: boolean;
};

/** Orientation of the score screens, chosen with the 🔄 button (never the phone's sensor). */
export type ScoreOrientation = "landscape" | "portrait";

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: "dark",
  scoreBackground: null,
  scoreText: null,
  onboardingDone: false,
};

export const SETTINGS_STORAGE_KEY = "app_settings_v1";

type ContextValue = {
  settings: AppSettings;
  theme: Theme;
  update: (patch: Partial<AppSettings>) => void;
  /** False until the saved settings are read. */
  loaded: boolean;
  /**
   * Score screens orientation: landscape at each launch, switched by the 🔄
   * button only. Not saved: the app always opens the scores in landscape.
   */
  scoreOrientation: ScoreOrientation;
  toggleScoreOrientation: () => void;
};

export const AppSettingsContext = createContext<ContextValue | null>(null);

/** Keeps only known keys with a valid type, so an old or broken save can't break the app. */
export function parseSettings(raw: string | null): AppSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const saved = JSON.parse(raw) as Record<string, unknown>;
    const out: AppSettings = { ...DEFAULT_SETTINGS };
    for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof AppSettings)[]) {
      if (typeof saved?.[key] === typeof DEFAULT_SETTINGS[key]) (out as Record<string, unknown>)[key] = saved[key];
    }
    out.scoreBackground = normalizeHexColor(saved?.scoreBackground);
    out.scoreText = normalizeHexColor(saved?.scoreText);
    if (!["auto", "dark", "light", "outdoor"].includes(out.themeMode)) out.themeMode = DEFAULT_SETTINGS.themeMode;
    return out;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const scheme = useColorScheme();
  const [scoreOrientation, setScoreOrientation] = useState<ScoreOrientation>("landscape");
  const toggleScoreOrientation = useCallback(
    () => setScoreOrientation((o) => (o === "landscape" ? "portrait" : "landscape")),
    [],
  );

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(SETTINGS_STORAGE_KEY)
      .then((raw) => { if (!cancelled) setSettings(parseSettings(raw)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoaded(true); });
    return () => { cancelled = true; };
  }, []);

  const update = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const theme = useMemo(
    () => withScoreColors(resolveTheme(settings.themeMode, scheme), settings.scoreBackground, settings.scoreText),
    [settings.themeMode, scheme, settings.scoreBackground, settings.scoreText],
  );
  const value = useMemo(
    () => ({ settings, theme, update, loaded, scoreOrientation, toggleScoreOrientation }),
    [settings, theme, update, loaded, scoreOrientation, toggleScoreOrientation],
  );

  return <AppSettingsContext.Provider value={value}>{children}</AppSettingsContext.Provider>;
}

/** Settings + setter. Without a provider (unit tests) the defaults, and changes are ignored. */
export function useAppSettings(): ContextValue {
  const ctx = useContext(AppSettingsContext);
  return (
    ctx ?? {
      settings: DEFAULT_SETTINGS,
      theme: resolveTheme(DEFAULT_SETTINGS.themeMode, "dark"),
      update: () => {},
      loaded: true,
      scoreOrientation: "landscape",
      toggleScoreOrientation: () => {},
    }
  );
}
