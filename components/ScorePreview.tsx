import { View, Text, StyleSheet } from "react-native";
import { t } from "@/i18n";

type Props = { background: string; text: string; testID?: string };

/** A mini score, "Team A  2 – 1  Team B", in the given colours. */
export default function ScorePreview({ background, text, testID }: Props) {
  return (
    <View style={[styles.box, { backgroundColor: background }]} testID={testID}>
      <Text style={[styles.team, { color: text }]} numberOfLines={1} adjustsFontSizeToFit>{t("common.teamA")}</Text>
      <Text style={[styles.score, { color: text }]}>2 – 1</Text>
      <Text style={[styles.team, styles.right, { color: text }]} numberOfLines={1} adjustsFontSizeToFit>{t("common.teamB")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: "#8884" },
  team: { flex: 1, fontSize: 15, fontWeight: "700" },
  right: { textAlign: "right" },
  score: { fontSize: 28, fontWeight: "900", fontVariant: ["tabular-nums"] },
});
