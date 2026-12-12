import type { ThemeName } from "@/theme";

export type Sport = "football" | "basketball" | "tennis" | "volleyball" | "rugby" | "cricket" | "baseball" | "hockey";

type Gradient = readonly [string, string, ...string[]];

/**
 * Subtle gradient behind each sport's score screen, top to bottom.
 * Dark theme: deep tones so white text keeps its contrast. Light theme: pale
 * tones for black text. Outdoor has none: a pure white background reads best
 * in full sun.
 */
export const SPORT_GRADIENTS: Record<Sport, Record<"dark" | "light", Gradient>> = {
  // grass pitch
  football: { dark: ["#06210f", "#0b3a1b", "#06210f"], light: ["#e3f4e6", "#cdebd3", "#e3f4e6"] },
  // orange / parquet
  basketball: { dark: ["#2a1405", "#43230b", "#2a1405"], light: ["#fbeedd", "#f3dcc0", "#fbeedd"] },
  // clay court
  tennis: { dark: ["#2b1209", "#4a2112", "#2b1209"], light: ["#fbe9e1", "#f3d3c3", "#fbe9e1"] },
  // indoor blue
  volleyball: { dark: ["#06142e", "#0c2450", "#06142e"], light: ["#e3edfb", "#cfdff6", "#e3edfb"] },
  // dark green
  rugby: { dark: ["#031a0c", "#072a14", "#031a0c"], light: ["#dcefe2", "#c4e3cf", "#dcefe2"] },
  // light green
  cricket: { dark: ["#10260c", "#1d3d15", "#10260c"], light: ["#eef8e4", "#dff0cc", "#eef8e4"] },
  // earth / sand
  baseball: { dark: ["#21160b", "#3a2814", "#21160b"], light: ["#f8f0e2", "#eedfc4", "#f8f0e2"] },
  // ice grey
  hockey: { dark: ["#10151b", "#1f2832", "#10151b"], light: ["#f1f5f8", "#dfe7ee", "#f1f5f8"] },
};

/** The gradient for a sport in a theme, or null when there is none. */
export function sportGradient(sport: Sport, theme: ThemeName): Gradient | null {
  if (theme === "outdoor") return null;
  return SPORT_GRADIENTS[sport][theme];
}
