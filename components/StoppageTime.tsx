import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { formatStoppage } from "@/hooks/useStoppageTime";
import { useThemedStyles, type Theme } from "@/theme";
import { t } from "@/i18n";
import InfoTip from "@/components/InfoTip";

type Props = {
  seconds: number;
  running: boolean;
  onToggle: () => void;
  onReset: () => void;
  /** Size of the main clock digits: the counter stays much smaller. */
  clockFont: number;
};

/**
 * Small added-time counter beside the match clock: "+X:XX". A tap starts or
 * stops it (time adds up); ↺ resets it, shown only when stopped with time
 * counted so it can't be hit by mistake while counting.
 */
export default function StoppageTime({ seconds, running, onToggle, onReset, clockFont }: Props) {
  const styles = useThemedStyles(makeStyles);
  const fontSize = Math.max(16, Math.round(clockFont * 0.3));

  return (
    <View style={styles.col}>
      <View style={styles.line}>
      <TouchableOpacity
        onPress={onToggle}
        style={[styles.pill, running && styles.pillRunning]}
        accessibilityRole="button"
        accessibilityLabel={`${t("stoppage.label")} ${formatStoppage(seconds)}`}
        accessibilityHint={t(running ? "stoppage.stop" : "stoppage.start")}
        accessibilityState={{ selected: running }}
        testID="stoppage-toggle"
      >
        <Text style={[styles.text, running && styles.textRunning, { fontSize }]} testID="stoppage-time">
          {seconds > 0 || running ? formatStoppage(seconds) : "⏱+"}
        </Text>
      </TouchableOpacity>
      <InfoTip text={t("info.stoppage")} testID="info-stoppage" />
      </View>
      {!running && seconds > 0 && (
        <TouchableOpacity
          onPress={onReset}
          style={styles.reset}
          accessibilityRole="button"
          accessibilityLabel={t("stoppage.reset")}
          testID="stoppage-reset"
        >
          <Text style={styles.resetText}>↺</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    col: { alignItems: "center", justifyContent: "center", marginLeft: 8 },
    line: { flexDirection: "row", alignItems: "center", gap: 2 },
    pill: {
      minHeight: 44,
      minWidth: 56,
      paddingHorizontal: 8,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 2,
      borderColor: c.scoreMuted,
    },
    pillRunning: { borderColor: "#f39c12" },
    text: { color: c.scoreMuted, fontWeight: "bold", fontVariant: ["tabular-nums"] },
    textRunning: { color: "#f39c12" },
    reset: { minHeight: 36, minWidth: 44, alignItems: "center", justifyContent: "center" },
    resetText: { color: c.scoreMuted, fontSize: 20 },
  });
