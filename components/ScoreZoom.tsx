import { Modal, Pressable, Text, View, StyleSheet, useWindowDimensions } from "react-native";
import { useTheme } from "@/theme";
import { t } from "@/i18n";
import { useSafePadding } from "@/hooks/useSafePadding";

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Team A's then team B's score, as shown on the screen. */
  scores: [string | number, string | number];
  isLandscape: boolean;
  /** Phone turned 180° (useFlippedLayout): team A on the right, as on the screen. */
  flipped?: boolean;
};

/**
 * The two scores alone, as big as the screen allows, on the user's score
 * colours: readable from far away. Fades in and out; a tap anywhere closes
 * it (it also closes by itself, see useScoreZoom). Nothing else is drawn: no
 * clock, buttons or names.
 */
export default function ScoreZoom({ visible, onClose, scores, isLandscape, flipped = false }: Props) {
  const theme = useTheme();
  const safePadding = useSafePadding();
  const { width, height } = useWindowDimensions();
  const [left, right] = flipped ? [scores[1], scores[0]] : scores;
  // Each score gets half of the long side; digits shrink to fit if needed.
  const fontSize = Math.round(isLandscape ? Math.min(height * 0.75, width * 0.3) : Math.min(width * 0.6, height * 0.3));

  const digits = [styles.digits, { color: theme.scoreText, fontSize, lineHeight: fontSize * 1.1 }];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={false}
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={["portrait", "landscape", "landscape-left", "landscape-right", "portrait-upside-down"]}
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.root, safePadding, { backgroundColor: theme.scoreBackground }]}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={`${scores[0]} – ${scores[1]}`}
        accessibilityHint={t("zoom.close")}
        testID="score-zoom"
      >
        <View style={[styles.scores, isLandscape ? styles.row : styles.column]}>
          <View style={styles.cell}>
            <Text style={digits} numberOfLines={1} adjustsFontSizeToFit testID="score-zoom-first">{left}</Text>
          </View>
          <View style={[styles.separator, isLandscape ? styles.separatorV : styles.separatorH, { backgroundColor: theme.scoreMuted }]} />
          <View style={styles.cell}>
            <Text style={digits} numberOfLines={1} adjustsFontSizeToFit testID="score-zoom-second">{right}</Text>
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scores: { flex: 1, alignItems: "center", justifyContent: "center", padding: 16 },
  row: { flexDirection: "row" },
  column: { flexDirection: "column" },
  cell: { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "center" },
  digits: { fontWeight: "900", fontVariant: ["tabular-nums"], textAlign: "center" },
  separator: { opacity: 0.5, borderRadius: 3 },
  separatorV: { width: 6, height: "40%" },
  separatorH: { height: 6, width: "40%" },
});
