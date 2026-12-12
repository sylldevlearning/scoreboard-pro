import type { ReactNode } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { formatClock } from "@/hooks/useScoreLayout";
import { t } from "@/i18n";
import { useThemedStyles, type Theme } from "@/theme";

type Props = {
  /** Seconds left. */
  seconds: number;
  /** Digits size, from useScoreLayout: bigger than the scores. */
  fontSize: number;
  /** Shows ▶ before the digits; pressed to start / resume the clock. */
  onStart?: () => void;
  /** Line above the digits (hockey: the period). */
  label?: ReactNode;
  /** Row under the digits (hockey: start / pause / next period). */
  controls?: ReactNode;
  /** Label and controls in a column beside the digits instead of above / under (landscape). */
  horizontal?: boolean;
};

/**
 * The match clock, the biggest text on the screen: during a match players
 * look at the clock more than at the score. Tabular digits so it doesn't
 * jiggle every second; shrinks to fit rather than overflow.
 */
export default function GameClock({ seconds, fontSize, onStart, label, controls, horizontal = false }: Props) {
  const styles = useThemedStyles(makeStyles);
  const side = label || controls ? (
    <View style={horizontal ? styles.side : styles.stacked}>
      {label}
      {horizontal ? controls : null}
    </View>
  ) : null;

  return (
    <View style={[styles.block, horizontal && styles.blockHorizontal]} accessibilityRole="timer">
      {horizontal ? null : side}
      <View style={styles.row}>
        {onStart && (
          <TouchableOpacity
            onPress={onStart}
            style={styles.start}
            accessibilityRole="button"
            accessibilityLabel={t("clock.start")}
          >
            <Text style={[styles.startText, { fontSize: Math.max(24, fontSize * 0.4) }]}>▶</Text>
          </TouchableOpacity>
        )}
        <Text
          style={[styles.digits, { fontSize, lineHeight: fontSize * 1.15 }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatClock(seconds)}
        </Text>
      </View>
      {horizontal ? side : controls}
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
  block: { alignItems: "center", justifyContent: "center", alignSelf: "stretch" },
  blockHorizontal: { flexDirection: "row", gap: 12 },
  stacked: { alignItems: "center" },
  side: { alignItems: "center", gap: 6 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", maxWidth: "100%" },
  start: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center", marginRight: 8 },
  startText: { color: "#2ecc71", fontWeight: "bold" },
  digits: { color: c.scoreText, fontWeight: "900", fontVariant: ["tabular-nums"], flexShrink: 1 },
});
