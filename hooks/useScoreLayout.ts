import { SAFE_MARGIN, useSafeInsets } from "@/hooks/useSafePadding";
import { createContext, useContext } from "react";
import { useWindowDimensions } from "react-native";

/** Height of the header row (orientation / menu buttons): a 44 dp touch target. */
export const HEADER_H = 44;
/**
 * Width of each side of the header (the menu buttons on the right, the same
 * space on the left) so the clock between them stays centred.
 */
export const HEADER_SIDE_W = 112;

/**
 * Width of "45:00" plus the ▶ button next to it, in em: tabular digits are
 * about 0.6 em, the colon 0.3 em, the button ~0.6 em; rounded up for safety.
 */
export const CLOCK_EM = 3.8;
/** The added-time counter beside the clock ("+X:XX" pill), in dp. */
export const STOPPAGE_W = 80;
/** Portrait: the counter sits under the digits instead, in a row this tall. */
export const STOPPAGE_H = 48;
/** The clock band is a bit taller than its digits. */
const CLOCK_LINE = 1.2;
/** Share of the screen height given to the clock digits. */
export const CLOCK_SHARE_LANDSCAPE = 0.3;
export const CLOCK_SHARE_PORTRAIT = 0.15;
/** The clock block (digits + extra rows) never takes more of the height than this. */
const CLOCK_MAX_SHARE = 0.45;
/** Score digits stay below this share of the clock's size: players look at the clock first. */
export const SCORE_TO_CLOCK = 0.8;

// Vertical space taken in a team panel by everything that isn't the score:
// team name + info line, eraser and the line under the score.
const LANDSCAPE_CHROME_H = 150;
/** Portrait: per stacked panel, the team name line + paddings. */
const PORTRAIT_PANEL_CHROME_H = 80;

const MIN_FONT = 36;
/** The clock may go a bit smaller on tiny landscape screens (clock + hockey column + added time). */
const MIN_CLOCK_FONT = 28;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/**
 * Size of the area the screens are rendered in, measured by the root layout.
 * It excludes the ad banner (home screen only), which the window dimensions don't.
 */
export const ContentSizeContext = createContext<{ width: number; height: number } | null>(null);

export type ScoreLayoutOptions = {
  /** The screen shows a match clock (football, rugby, basketball, hockey). */
  hasClock?: boolean;
  /** Portrait: extra rows above/under the digits (hockey: period name + buttons), in dp. */
  clockExtraH?: number;
  /** Landscape: the same items in a column beside the digits: its width and height, in dp. */
  clockSide?: { width: number; height: number };
  /** The clock has the added-time counter beside / under it (default). Rugby: none. */
  hasStoppage?: boolean;
};

export type ScoreLayout = {
  width: number;
  height: number;
  isLandscape: boolean;
  isPortrait: boolean;
  /** Font size of the score digits. */
  scoreFont: number;
  /** Font size of the clock digits; 0 without a clock. */
  clockFont: number;
  /** Height of the clock block (digits + extra rows); 0 without a clock. */
  clockH: number;
};

/**
 * Font sizes for a score screen of the given size. Pure, so it can be checked
 * for many screen sizes (see __tests__/hooks/useScoreLayout.test.ts).
 *
 * With a clock, the clock gets the biggest digits: in landscape it sits in the
 * header band between the buttons, in portrait in its own band under the
 * header. The scores share the rest and stay at most SCORE_TO_CLOCK × the clock.
 */
export function computeScoreLayout(
  width: number,
  height: number,
  { hasClock = false, clockExtraH = 0, clockSide, hasStoppage = true }: ScoreLayoutOptions = {},
): ScoreLayout {
  const isLandscape = width > height;

  let clockFont = 0;
  let clockH = 0;
  if (hasClock) {
    const sideW = isLandscape ? clockSide?.width ?? 0 : 0;
    const stoppageW = hasStoppage ? STOPPAGE_W : 0;
    const stoppageH = hasStoppage ? STOPPAGE_H : 0;
    const extraH = isLandscape ? (clockSide ? 0 : clockExtraH) : clockExtraH + stoppageH;
    const maxByWidth = isLandscape
      ? (width - 2 * HEADER_SIDE_W - sideW - stoppageW) / CLOCK_EM
      : (width * 0.92) / CLOCK_EM;
    // The digits get a share of the height; the extra rows come on top of it,
    // but the whole block never takes more than CLOCK_MAX_SHARE of the screen.
    const share = isLandscape ? CLOCK_SHARE_LANDSCAPE : CLOCK_SHARE_PORTRAIT;
    const maxByHeight = Math.min(share * height, CLOCK_MAX_SHARE * height - extraH) / CLOCK_LINE;
    clockFont = clamp(Math.min(maxByWidth, maxByHeight), MIN_CLOCK_FONT, 200);
    clockH = clockFont * CLOCK_LINE + extraH;
    // A side column taller than the digits sets the band height.
    if (isLandscape && clockSide) clockH = Math.max(clockH, clockSide.height);
  }

  // Landscape: the clock shares the header row. Portrait: it adds a band.
  const topH = isLandscape ? Math.max(HEADER_H, clockH) : HEADER_H + clockH;
  const available = height - topH;

  let scoreFont = isLandscape
    ? Math.min((available - LANDSCAPE_CHROME_H) * 0.95, width * 0.13)
    : // Portrait: two panels stacked, each with the score beside its buttons.
      Math.min((available / 2 - PORTRAIT_PANEL_CHROME_H) * 0.9, width * 0.3);
  scoreFont = clamp(scoreFont, MIN_FONT, isLandscape ? 150 : 120);
  // Applied after the minimum: even on a tiny screen the clock stays first.
  if (hasClock) scoreFont = Math.min(scoreFont, Math.floor(clockFont * SCORE_TO_CLOCK));

  return { width, height, isLandscape, isPortrait: !isLandscape, scoreFont, clockFont, clockH };
}

/** Orientation + font sizes for the score screens (see computeScoreLayout). */
export function useScoreLayout(options: ScoreLayoutOptions = {}): ScoreLayout {
  const window = useWindowDimensions();
  const content = useContext(ContentSizeContext);
  const isLandscape = window.width > window.height;
  // The measured size lags one layout behind a rotation: ignore it until it
  // matches the new orientation.
  const { width, height } =
    content && content.width > 0 && (content.width > content.height) === isLandscape
      ? content
      : window;
  // The score screens are padded by the safe area + SAFE_MARGIN (ScoreScreen).
  const insets = useSafeInsets();
  return computeScoreLayout(
    Math.max(1, width - insets.left - insets.right - 2 * SAFE_MARGIN),
    Math.max(1, height - insets.top - insets.bottom - 2 * SAFE_MARGIN),
    options,
  );
}

/** "45:00" — minutes and seconds (also past an hour: "90:00"). */
export function formatClock(seconds: number): string {
  const s = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
}
