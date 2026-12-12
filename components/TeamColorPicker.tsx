import { View, Text, Pressable, StyleSheet } from "react-native";
import { useTeamColors } from "@/hooks/useTeamColors";
import { TEAM_COLORS, TEAM_COLOR_KEYS } from "@/theme/teamColors";
import { useThemedStyles, type Theme } from "@/theme";
import { t } from "@/i18n";

type Props = {
  sport: string;
  teamA: string;
  teamB: string;
};

/** One row of colour circles per team: tap a circle to dress the team. Saved per sport. */
export default function TeamColorPicker({ sport, teamA, teamB }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { colors, setColor } = useTeamColors(sport);

  return (
    <View style={styles.block}>
      <Text style={styles.label}>{t("colors.title")}</Text>
      {(["A", "B"] as const).map((team) => (
        <View key={team} style={styles.team}>
          <Text style={styles.teamName} numberOfLines={1}>{team === "A" ? teamA : teamB}</Text>
          <View style={styles.circles} accessibilityRole="radiogroup">
            {TEAM_COLOR_KEYS.map((key) => {
              const selected = colors[team] === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setColor(team, key)}
                  style={[styles.hit]}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`${team === "A" ? teamA : teamB} : ${t(`colors.${key}`)}`}
                >
                  <View style={[styles.circle, { backgroundColor: TEAM_COLORS[key] }, selected && styles.selected]}>
                    {selected && <Text style={[styles.check, { color: key === "white" || key === "yellow" || key === "cyan" ? "#000" : "#fff" }]}>✓</Text>}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    block: { marginVertical: 8, gap: 6 },
    label: { color: c.muted, fontSize: 14, textAlign: "center" },
    team: { gap: 2 },
    teamName: { color: c.text, fontSize: 14 },
    circles: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center" },
    // 44 dp touch target around a 30 dp circle
    hit: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
    circle: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: "center",
      justifyContent: "center",
      // keeps white visible on light themes and black on dark ones
      borderWidth: 1,
      borderColor: c.name === "dark" ? "#666" : "#000",
    },
    selected: { width: 38, height: 38, borderRadius: 19, borderWidth: 3, borderColor: c.text },
    check: { fontSize: 18, fontWeight: "900" },
  });
