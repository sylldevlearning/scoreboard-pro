import {
  CLOCK_EM,
  CLOCK_SHARE_LANDSCAPE,
  CLOCK_SHARE_PORTRAIT,
  HEADER_H,
  HEADER_SIDE_W,
  SCORE_TO_CLOCK,
  STOPPAGE_H,
  STOPPAGE_W,
  computeScoreLayout,
  formatClock,
} from "@/hooks/useScoreLayout";

/** Logical sizes (dp) of common screens, portrait. */
const SCREENS: [string, number, number][] = [
  ["small phone (iPhone SE 1st gen)", 320, 568],
  ["compact Android", 360, 640],
  ["Nokia 5.4", 360, 760],
  ["Pixel 7 / Galaxy S23", 393, 852],
  ["large phone (S24 Ultra)", 412, 915],
  ["small tablet", 600, 960],
  ["tablet", 800, 1280],
];

const CASES = SCREENS.flatMap(([name, w, h]) => [
  [`${name}, portrait`, w, h] as const,
  [`${name}, landscape`, h, w] as const,
]);

/** Width of the clock digits + ▶, see CLOCK_EM. */
const clockWidth = (font: number) => font * CLOCK_EM;
/** Width of a 3-digit score ("112"), tabular digits ≈ 0.6 em. */
const scoreWidth = (font: number) => font * 0.6 * 3;

describe("computeScoreLayout", () => {
  describe.each(CASES)("%s (%i×%i)", (_name, width, height) => {
    const isLandscape = width > height;

    it("detects the orientation", () => {
      expect(computeScoreLayout(width, height).isLandscape).toBe(isLandscape);
    });

    describe("with a clock (football, rugby, basketball, hockey)", () => {
      const EXTRA = [0, 72]; // plain clock, hockey (period name + buttons)
      const SIDE = { width: 150, height: 130 }; // hockey in landscape: beside the digits
      const layouts = EXTRA.map((clockExtraH) =>
        computeScoreLayout(width, height, { hasClock: true, clockExtraH, clockSide: clockExtraH ? SIDE : undefined }));

      it.each(layouts.map((l, i) => [i, l] as const))("the clock is bigger than the scores (%i)", (_i, l) => {
        expect(l.clockFont).toBeGreaterThan(l.scoreFont);
        expect(l.scoreFont).toBeLessThanOrEqual(l.clockFont * SCORE_TO_CLOCK + 0.001);
      });

      it.each(layouts.map((l, i) => [i, l] as const))("the clock fits the width (%i)", (_i, l) => {
        // landscape: added-time counter beside the clock; portrait: under it
        const room = isLandscape ? width - 2 * HEADER_SIDE_W - (EXTRA[_i] ? SIDE.width : 0) - STOPPAGE_W : width;
        expect(clockWidth(l.clockFont)).toBeLessThanOrEqual(room);
      });

      it.each(layouts.map((l, i) => [i, l] as const))("the clock leaves most of the height to the teams (%i)", (i, l) => {
        const top = isLandscape ? Math.max(HEADER_H, l.clockH) : HEADER_H + l.clockH;
        const share = isLandscape ? CLOCK_SHARE_LANDSCAPE : CLOCK_SHARE_PORTRAIT;
        // digits share + their line spacing + header (portrait) + the extra rows / side column
        const extra = isLandscape ? (EXTRA[i] ? SIDE.height : 0) : EXTRA[i] + STOPPAGE_H;
        expect(top).toBeLessThanOrEqual(Math.max(height * share * 1.21, extra) + (isLandscape ? 0 : HEADER_H) + (isLandscape ? 0 : extra));
        expect(top).toBeLessThanOrEqual(height * 0.5);
      });
    });

    describe("without a clock (volleyball, tennis, cricket, baseball)", () => {
      const l = computeScoreLayout(width, height);

      it("has no clock", () => {
        expect(l.clockFont).toBe(0);
        expect(l.clockH).toBe(0);
      });

      it("keeps the score readable", () => {
        expect(l.scoreFont).toBeGreaterThanOrEqual(36);
      });

      it("a 3-digit score fits its column", () => {
        // landscape: half the screen; portrait (stacked panels): beside the buttons
        expect(scoreWidth(l.scoreFont)).toBeLessThanOrEqual(width * (isLandscape ? 0.5 : 0.55));
      });

      it("the score fits its panel's height", () => {
        if (isLandscape) return;
        expect(l.scoreFont * 1.2).toBeLessThanOrEqual((height - HEADER_H) / 2 - 60);
      });
    });
  });

  it("gives the scores more room when there is no clock", () => {
    const withClock = computeScoreLayout(393, 852, { hasClock: true });
    const without = computeScoreLayout(393, 852);
    expect(without.scoreFont).toBeGreaterThanOrEqual(withClock.scoreFont);
  });
});

describe("formatClock", () => {
  it.each([
    [2700, "45:00"],
    [599, "09:59"],
    [61, "01:01"],
    [0, "00:00"],
    [-5, "00:00"],
    [Number.NaN, "00:00"],
  ])("%p → %s", (seconds, text) => {
    expect(formatClock(seconds)).toBe(text);
  });
});
