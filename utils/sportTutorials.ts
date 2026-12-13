import type { SportKey } from "@/utils/sportOrder";

/** One tutorial step: its texts are `tutorial.steps.<id>.title` / `.text`. */
export type TutorialStepId =
  | "score_football" | "score_rugby" | "score_basketball" | "score_hockey"
  | "score_tennis" | "score_volleyball" | "score_cricket" | "score_baseball"
  | "clock" | "stoppage" | "halves"
  | "clock_football" | "stoppage_football" | "clock_rugby"
  | "cards_football" | "cards_rugby" | "timeouts_basketball"
  | "periods_hockey" | "penalties_hockey"
  | "sets_volleyball" | "extras_volleyball" | "sets_tennis"
  | "innings_cricket" | "innings_baseball"
  | "zoom" | "rotate";

export const STEP_ICONS: Record<TutorialStepId, string> = {
  score_football: "⚽", score_rugby: "🏉", score_basketball: "🏀", score_hockey: "🏒",
  score_tennis: "🎾", score_volleyball: "🏐", score_cricket: "🏏", score_baseball: "⚾",
  clock: "⏯️", stoppage: "⏱️", halves: "🔚",
  clock_football: "⏯️", stoppage_football: "⏱️", clock_rugby: "⏯️",
  cards_football: "🟨", cards_rugby: "🟨", timeouts_basketball: "⏳",
  periods_hockey: "🔢", penalties_hockey: "🚨",
  sets_volleyball: "🏆", extras_volleyball: "⏳", sets_tennis: "🏆",
  innings_cricket: "📦", innings_baseball: "🔢",
  zoom: "🔍", rotate: "🔄",
};

/** Basketball: the clock counts each quarter down. */
const CLOCK: TutorialStepId[] = ["clock", "stoppage", "halves"];
const END: TutorialStepId[] = ["zoom", "rotate"];

/**
 * Each sport's tutorial: scoring, then the clock (4 clock sports), its own
 * controls, zoom and rotation. Football and rugby count up (0 → 45 → 90,
 * 0 → 40 → 80); only football has added time, counted down at the end of a half.
 */
export const SPORT_TUTORIALS: Record<SportKey, TutorialStepId[]> = {
  football: ["score_football", "clock_football", "stoppage_football", "cards_football", ...END],
  rugby: ["score_rugby", "clock_rugby", "cards_rugby", ...END],
  basketball: ["score_basketball", ...CLOCK, "timeouts_basketball", ...END],
  hockey: ["score_hockey", "clock", "stoppage", "periods_hockey", "penalties_hockey", ...END],
  volleyball: ["score_volleyball", "sets_volleyball", "extras_volleyball", ...END],
  tennis: ["score_tennis", "sets_tennis", ...END],
  cricket: ["score_cricket", "innings_cricket", ...END],
  baseball: ["score_baseball", "innings_baseball", ...END],
};
