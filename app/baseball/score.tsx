import { useEffect, useState, useCallback } from "react";
import { useKeepAwake } from "expo-keep-awake";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { usePersistedScore } from "@/hooks/usePersistedScore";
import { useConfirmLeave } from "@/hooks/useConfirmLeave";
import { useFlippedLayout } from "@/hooks/useFlippedLayout";
import { useScoreLayout } from "@/hooks/useScoreLayout";
import ResumeModal from "@/components/ResumeModal";
import SettingsModal from "@/components/SettingsModal";
import ScoreScreen from "@/components/ScoreScreen";
import ScoreHeader from "@/components/ScoreHeader";
import TeamPanel from "@/components/TeamPanel";
import { applyInningScore, emptyInnings, parseInningsInput, totalRuns } from "@/utils/scoring/baseball";
import { t } from "@/i18n";
import { useTheme, useThemedStyles, type Theme } from "@/theme";
import TeamColorPicker from "@/components/TeamColorPicker";
import { useTeamColors } from "@/hooks/useTeamColors";
import { TEAM_COLORS, onTeamColor } from "@/theme/teamColors";

type BaseballSave = { teamA: string; teamB: string; scoresA: number[]; scoresB: number[] };

export default function BaseballScore() {
  const styles = useThemedStyles(makeStyles);
  const { colors: teamColors } = useTeamColors("baseball");
  const c = useTheme();
  // Keep the screen on for the whole match; released when leaving the screen.
  useKeepAwake();
  const [innings, setInnings] = useState(6);
  const [inningsInput, setInningsInput] = useState("6");
  const [teamA, setTeamA] = useState(() => t("common.teamA"));
  const [teamB, setTeamB] = useState(() => t("common.teamB"));
  const [scoresA, setScoresA] = useState<number[]>(emptyInnings(6));
  const [scoresB, setScoresB] = useState<number[]>(emptyInnings(6));
  const [showModal, setShowModal] = useState(false);
  const { width, isLandscape } = useScoreLayout();
  // Phone turned 180° towards the players: swap the two table rows to keep
  // each team on the same physical edge of the phone.
  const isFlipped = useFlippedLayout(isLandscape);
  const { save, resume: resumeSave, clear: clearSave, hasSavedScore, isLoaded } = usePersistedScore<BaseballSave>("baseball");

  useEffect(() => {
    if (!isLoaded) return;
    save({ teamA, teamB, scoresA, scoresB });
  }, [teamA, teamB, scoresA, scoresB, isLoaded, save]);

  const handleResume = useCallback(() => {
    const data = resumeSave();
    if (!data) return;
    setTeamA(data.teamA); setTeamB(data.teamB);
    setScoresA(data.scoresA); setScoresB(data.scoresB);
    setInnings(data.scoresA.length);
    setInningsInput(String(data.scoresA.length));
  }, [resumeSave]);

  // Only a change made from the settings resets the board; restoring a game
  // sets innings directly and keeps its scores.
  const handleInningsChange = (text: string) => {
    setInningsInput(text);
    const n = parseInningsInput(text);
    if (n === null || n === innings) return;
    setInnings(n);
    setScoresA(emptyInnings(n));
    setScoresB(emptyInnings(n));
  };

  const handleScoreChange = (team: "A" | "B", inning: number, delta: number) => {
    if (team === "A") setScoresA((s) => applyInningScore(s, inning, delta));
    else setScoresB((s) => applyInningScore(s, inning, delta));
  };

  const reset = useCallback(() => {
    setScoresA(emptyInnings(innings));
    setScoresB(emptyInnings(innings));
  }, [innings]);

  const total = totalRuns;

  // Landscape: the table stretches to the screen width (it still scrolls when
  // there are too many innings to fit).
  const nameW = isLandscape ? 120 : 60;
  const cellW = isLandscape
    ? Math.max(48, Math.min(96, (width - 40 - nameW) / (innings + 1)))
    : 60;
  const nameCell = [styles.cell, { width: nameW }];
  const cell = [styles.cell, { width: cellW }];

  // Android back button: confirm before leaving a match in progress.
  useConfirmLeave(scoresA.some((s) => s > 0) || scoresB.some((s) => s > 0));

  return (
    <ScoreScreen sport="baseball">
      <ResumeModal
        visible={hasSavedScore}
        onResume={handleResume}
        onDiscard={clearSave}
      />

      {/* MODAL */}
      <SettingsModal visible={showModal} onClose={() => setShowModal(false)} onReset={reset}>
        <TeamColorPicker sport="baseball" teamA={teamA} teamB={teamB} />
        <TextInput
          placeholder={t("common.teamAName")}
          value={teamA}
          onChangeText={setTeamA}
          style={styles.input}
        />
        <TextInput
          placeholder={t("common.teamBName")}
          value={teamB}
          onChangeText={setTeamB}
          style={styles.input}
        />
        <Text style={styles.inputTitle}>{t("settings.innings")}</Text>
        <TextInput
          placeholder={t("settings.innings")}
          keyboardType="numeric"
          value={inningsInput}
          onChangeText={handleInningsChange}
          style={styles.input}
        />
      </SettingsModal>

      <ScoreHeader
        icon={<MaterialCommunityIcons name="baseball-bat" size={26} color={c.text} />}
        onMenu={() => setShowModal(true)}
      />

      {/* Scrolls sideways when the innings don't fit the screen width. */}
      <ScrollView horizontal style={styles.table} contentContainerStyle={isLandscape && styles.tableLandscape}>
        <View>
          <View style={styles.row}>
            <Text style={nameCell}></Text>
            {Array.from({ length: innings }).map((_, i) => (
              <Text key={i} style={cell}>{i + 1}</Text>
            ))}
            <Text style={cell}>{t("baseball.total")}</Text>
          </View>

          {(isFlipped
            ? [{ team: teamB, scores: scoresB, id: "B" }, { team: teamA, scores: scoresA, id: "A" }]
            : [{ team: teamA, scores: scoresA, id: "A" }, { team: teamB, scores: scoresB, id: "B" }]
          ).map(({ team, scores, id }) => (
            <View key={id} style={styles.row}>
              <Text
                style={[nameCell, styles.teamCell, {
                  backgroundColor: TEAM_COLORS[teamColors[id as "A" | "B"]],
                  color: onTeamColor(teamColors[id as "A" | "B"]),
                }]}
                numberOfLines={1}
                testID={`team-cell-${id}`}
              >
                {team}
              </Text>
              {scores.map((score, i) => (
                <View key={i} style={[styles.scoreCell, { width: cellW }]}>
                  <TouchableOpacity onPress={() => handleScoreChange(id as "A" | "B", i, -1)}>
                    <Text style={styles.control}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.score}>{score}</Text>
                  <TouchableOpacity onPress={() => handleScoreChange(id as "A" | "B", i, 1)}>
                    <Text style={styles.control}>+</Text>
                  </TouchableOpacity>
                </View>
              ))}
              <Text style={[cell, styles.total]}>{total(scores)}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </ScoreScreen>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
  table: { flexGrow: 0, marginTop: 16 },
  teamCell: { borderRadius: 6, overflow: "hidden", fontWeight: "bold" },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  cell: {
    width: 60,
    color: c.text,
    textAlign: "center",
    padding: 8,
    fontWeight: "bold",
  },
  total: { fontSize: 22 },
  tableLandscape: { flexGrow: 1, justifyContent: "center" },
  scoreCell: {
    width: 60,
    alignItems: "center",
  },
  score: {
    fontSize: 28,
    color: c.text,
  },
  control: {
    color: "#9aad61",
    fontSize: 28,
    fontWeight: "bold",
  },
  inputTitle: {
    fontSize: 12,
    color: c.text,
    marginBottom: 2,
    textAlign: "center",
  },
  input: {
    backgroundColor: c.input,
    color: c.text,
    padding: 10,
    borderRadius: 6,
    marginBottom: 10,
  },
});
