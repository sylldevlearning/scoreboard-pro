import type { Theme } from "@/theme";

/** Colours a team can wear (≥ 10 so every common jersey colour is there). */
export const TEAM_COLORS = {
  red: "#e53935",
  blue: "#1e63d6",
  green: "#2e9d46",
  yellow: "#ffd600",
  white: "#ffffff",
  black: "#111111",
  orange: "#fb8c00",
  purple: "#8e24aa",
  pink: "#ec407a",
  cyan: "#00bcd4",
} as const;

export type TeamColorKey = keyof typeof TEAM_COLORS;
export const TEAM_COLOR_KEYS = Object.keys(TEAM_COLORS) as TeamColorKey[];

export type TeamColors = { A: TeamColorKey; B: TeamColorKey };
export const DEFAULT_TEAM_COLORS: TeamColors = { A: "blue", B: "red" };

export function isTeamColorKey(value: unknown): value is TeamColorKey {
  return typeof value === "string" && value in TEAM_COLORS;
}

/**
 * Look of a team panel in its colour, readable in every theme: a light tint of
 * the colour behind the (unchanged) text and a solid border. Outdoor keeps the
 * white background (maximum contrast) with a thicker border. Colours that
 * would vanish on the background (white on light, black on dark) get a
 * contrasting outline instead.
 */
export function teamPanelStyle(key: TeamColorKey, theme: Theme) {
  const hex = TEAM_COLORS[key];
  const vanishes = (theme.name !== "dark" && key === "white") || (theme.name === "dark" && key === "black");
  const tint = theme.name === "outdoor" || vanishes ? "transparent" : `${hex}${theme.name === "dark" ? "40" : "33"}`;
  return {
    backgroundColor: tint,
    borderColor: vanishes ? (theme.name === "dark" ? "#bbb" : "#000") : hex,
    borderWidth: theme.name === "outdoor" ? 6 : 3,
    borderRadius: 12,
    padding: 4,
  } as const;
}

/** Text colour to put on a full team colour. */
export function onTeamColor(key: TeamColorKey): string {
  return key === "white" || key === "yellow" || key === "cyan" ? "#000" : "#fff";
}

/** True for colours too light to show on a light background without an outline. */
export function isLightColor(key: TeamColorKey): boolean {
  return key === "white" || key === "yellow";
}
