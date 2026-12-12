/** Colours offered for the score screen background and text (all sports). */
export const SCORE_COLORS = {
  black: "#000000",
  white: "#ffffff",
  blue: "#1e63d6",
  green: "#2e9d46",
  red: "#e53935",
  orange: "#fb8c00",
  purple: "#8e24aa",
  grey: "#757575",
  yellow: "#ffd600",
  cyan: "#00bcd4",
  brown: "#6d4c41",
  pink: "#ec407a",
} as const;

export type ScoreColorKey = keyof typeof SCORE_COLORS;
export const SCORE_COLOR_KEYS = Object.keys(SCORE_COLORS) as ScoreColorKey[];

/**
 * "#abc", "abc", "#AABBCC" → "#aabbcc"; anything else → null.
 * Used for the custom colour field and to check saved settings.
 */
export function normalizeHexColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(v)) return `#${v.split("").map((x) => x + x).join("")}`;
  if (/^[0-9a-f]{6}$/.test(v)) return `#${v}`;
  return null;
}

const luminance = (hex: string) => {
  const h = normalizeHexColor(hex) ?? "#000000";
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast ratio between two colours (1 to 21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Below this, big scores become hard to read from a distance: the picker warns. */
export const MIN_SCORE_CONTRAST = 3;
