import type { ReactNode } from "react";
import { View, StyleSheet } from "react-native";
import { useTheme } from "@/theme";
import { teamPanelStyle, type TeamColorKey } from "@/theme/teamColors";

type Props = {
  side: "A" | "B";
  isLandscape: boolean;
  /** Panels swapped (phone turned 180°, see useFlippedLayout): team A sits on the right. */
  flipped?: boolean;
  /** Team name. */
  title: ReactNode;
  /** Small status lines under the name (players count, cards…). */
  info?: ReactNode;
  /** Shown just before the score (usually the eraser). */
  scoreAside?: ReactNode;
  score: ReactNode;
  /** Shown just after the score (sets, games…). */
  meta?: ReactNode;
  /** Scoring / card buttons. */
  actions?: ReactNode;
  /** Team colour (tint + border of the panel). */
  color?: TeamColorKey;
};

/**
 * One team's block on a score screen: name on top, then score and buttons
 * side by side.
 * Landscape: the two panels sit side by side, buttons on the outer edge of
 * the screen and score towards the centre like a real scoreboard.
 * Portrait: the panels are stacked top / bottom, each one full width, score
 * on the left and buttons on the right.
 */
export default function TeamPanel({ side, isLandscape, flipped = false, title, info, scoreAside, score, meta, actions, color }: Props) {
  const theme = useTheme();
  const colored = color ? teamPanelStyle(color, theme) : null;
  // Buttons on the outer edge in landscape: the left panel shows them on its left.
  const reversed = isLandscape && (side === "A") !== flipped;

  return (
    <View style={[styles.panel, colored]} testID={`team-panel-${side}`}>
      <View style={styles.head}>
        {title}
        {info}
      </View>
      <View style={[styles.body, reversed && styles.bodyReversed]}>
        <View style={styles.scoreCol}>
          {scoreAside}
          {score}
          {meta}
        </View>
        {actions ? <View style={styles.actionsCol}>{actions}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, alignSelf: "stretch", alignItems: "center", gap: 4 },
  head: { alignItems: "center", gap: 2, maxWidth: "100%" },
  body: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, alignSelf: "stretch" },
  bodyReversed: { flexDirection: "row-reverse" },
  scoreCol: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4 },
  actionsCol: { alignItems: "center", justifyContent: "center", gap: 8 },
});
