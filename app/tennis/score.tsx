import { useState, useEffect, useCallback } from "react";
import { useKeepAwake } from "expo-keep-awake";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
} from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { usePersistedScore } from "@/hooks/usePersistedScore";
import { useConfirmLeave } from "@/hooks/useConfirmLeave";
import { useFlippedLayout, flippedRow } from "@/hooks/useFlippedLayout";
import { useScoreLayout } from "@/hooks/useScoreLayout";
import ResumeModal from "@/components/ResumeModal";
import SettingsModal from "@/components/SettingsModal";
import ScoreScreen from "@/components/ScoreScreen";
import ScoreHeader from "@/components/ScoreHeader";
import TeamPanel from "@/components/TeamPanel";
import {
  applyPoint,
  eraseLastPoint,
  type SnapshotEntry,
  type TennisScore,
  type TennisState,
} from "@/utils/scoring/tennis";
import { t } from "@/i18n";
import { useTheme, useThemedStyles, type Theme } from "@/theme";
import ScoreZoom from "@/components/ScoreZoom";
import { useScoreZoom } from "@/hooks/useScoreZoom";
import SportTutorial from "@/components/SportTutorial";
import InfoTip from "@/components/InfoTip";
import { useSportTutorial } from "@/hooks/useSportTutorial";

/** Hold a score this long to show it full screen (a tap still scores). */
const ZOOM_LONG_PRESS_MS = 500;

type TennisSave = {
  scoreA: TennisScore; scoreB: TennisScore;
  gamesA: number; gamesB: number;
  setsA: number; setsB: number;
  setsHistory: number[][];
  teamA: string; teamB: string;
  isTieBreak: boolean;
  setsToWin?: number; gamesToWinSet?: number; tieBreakEnabled?: boolean;
};

export default function TennisScore() {
  const styles = useThemedStyles(makeStyles);
  const c = useTheme();
  // Keep the screen on for the whole match; released when leaving the screen.
  useKeepAwake();
  const [scoreA, setScoreA] = useState<TennisScore>(0);
  const [scoreB, setScoreB] = useState<TennisScore>(0);
  const [teamA, setTeamA] = useState(() => t("common.playerA"));
  const [teamB, setTeamB] = useState(() => t("common.playerB"));
  const [showModal, setShowModal] = useState(false);
  const [gamesA, setGamesA] = useState(0);
  const [gamesB, setGamesB] = useState(0);
  const [setsHistory, setSetsHistory] = useState<number[][]>([]);
  const [setsA, setSetsA] = useState(0);
  const [setsB, setSetsB] = useState(0);
  const [setsToWin, setSetsToWin] = useState(2);
  const [gamesToWinSet, setGamesToWinSet] = useState(6);
  const [tieBreakEnabled, setTieBreakEnabled] = useState(true);
  const [isTieBreak, setIsTieBreak] = useState(false);
  const [matchWinner, setMatchWinner] = useState<"A" | "B" | null>(null);
  const [snapshotStack, setSnapshotStack] = useState<SnapshotEntry[]>([]);

  const { isLandscape, scoreFont } = useScoreLayout();
  // Phone turned 180° towards the players: swap the teams to keep them on the same physical side.
  const isFlipped = useFlippedLayout(isLandscape);
  // Long press on a score: both scores full screen for a few seconds.
  const zoom = useScoreZoom();
  // First time this sport is opened: its tutorial (again from the ☰ menu).
  const tutorial = useSportTutorial("tennis");
  const { save, resume: resumeSave, clear: clearSave, hasSavedScore, isLoaded } = usePersistedScore<TennisSave>("tennis");

  useEffect(() => {
    if (!isLoaded) return;
    save({ scoreA, scoreB, gamesA, gamesB, setsA, setsB, setsHistory, teamA, teamB, isTieBreak, setsToWin, gamesToWinSet, tieBreakEnabled });
  }, [scoreA, scoreB, gamesA, gamesB, setsA, setsB, setsHistory, teamA, teamB, isTieBreak, setsToWin, gamesToWinSet, tieBreakEnabled, isLoaded, save]);

  const isMatchOver = setsA >= setsToWin || setsB >= setsToWin;

  const handleResume = useCallback(() => {
    const data = resumeSave();
    if (!data) return;
    setScoreA(data.scoreA); setScoreB(data.scoreB);
    setGamesA(data.gamesA); setGamesB(data.gamesB);
    setSetsA(data.setsA); setSetsB(data.setsB);
    setSetsHistory(data.setsHistory);
    setTeamA(data.teamA); setTeamB(data.teamB);
    setIsTieBreak(data.isTieBreak);
    // Older saves don't have the match settings: keep the current ones.
    if (data.setsToWin !== undefined) setSetsToWin(data.setsToWin);
    if (data.gamesToWinSet !== undefined) setGamesToWinSet(data.gamesToWinSet);
    if (data.tieBreakEnabled !== undefined) setTieBreakEnabled(data.tieBreakEnabled);
    setSnapshotStack([]);
  }, [resumeSave]);

  const resetMatch = useCallback(() => {
    setScoreA(0); setScoreB(0);
    setGamesA(0); setGamesB(0);
    setSetsA(0); setSetsB(0);
    setSetsHistory([]);
    setIsTieBreak(false);
    setSnapshotStack([]);
  }, []);

  const applyState = (s: TennisState) => {
    setScoreA(s.scoreA); setScoreB(s.scoreB);
    setGamesA(s.gamesA); setGamesB(s.gamesB);
    setSetsA(s.setsA); setSetsB(s.setsB);
    setSetsHistory(s.setsHistory);
    setIsTieBreak(s.isTieBreak);
    setMatchWinner(s.matchWinner);
  };

  // Erase last point scored by the given team (see eraseLastPoint).
  const handleErase = (team: "A" | "B") => {
    const { stack, state } = eraseLastPoint(snapshotStack, team);
    if (!state) return;
    applyState(state);
    setSnapshotStack(stack);
  };

  const handlePoint = (team: "A" | "B") => {
    if (isMatchOver) return;
    const current: TennisState = { scoreA, scoreB, gamesA, gamesB, setsA, setsB, setsHistory, isTieBreak, matchWinner };
    setSnapshotStack(prev => [...prev, { by: team, state: current }]);
    applyState(applyPoint(current, team, { gamesToWinSet, setsToWin, tieBreakEnabled }));
  };

  const pad = (text: string, length: number) =>
    text + " ".repeat(Math.max(0, length - text.length));

  // Set scores: under the players in portrait, between them in landscape.
  const nameWidth = Math.max(teamA.length, teamB.length);
  const history = (
    <View style={[styles.historyBox, isLandscape && styles.historyBoxLandscape]}>
      <Text style={styles.historyRow} numberOfLines={1} adjustsFontSizeToFit>
        {pad(teamA, nameWidth)} :{" "}
        {setsHistory.map((s) => s[0]).join("   ")}
      </Text>
      <Text style={styles.historyRow} numberOfLines={1} adjustsFontSizeToFit>
        {pad(teamB, nameWidth)} :{" "}
        {setsHistory.map((s) => s[1]).join("   ")}
      </Text>
    </View>
  );

  // Android back button: confirm before leaving a match in progress.
  useConfirmLeave(scoreA !== 0 || scoreB !== 0 || gamesA > 0 || gamesB > 0 || setsA > 0 || setsB > 0);

  return (
    <ScoreScreen style={styles.container}>
      <ScoreZoom visible={zoom.visible} onClose={zoom.close} scores={[String(scoreA), String(scoreB)]} isLandscape={isLandscape} flipped={isFlipped} />
      <SportTutorial sport="tennis" visible={tutorial.visible} onClose={tutorial.close} />
      <ResumeModal visible={hasSavedScore} onResume={handleResume} onDiscard={clearSave} />

      <SettingsModal onTutorial={tutorial.replay} visible={showModal} onClose={() => setShowModal(false)} onReset={resetMatch}>
        <TextInput placeholder={t("common.playerAName")} value={teamA} onChangeText={setTeamA} style={styles.input} />
        <TextInput placeholder={t("common.playerBName")} value={teamB} onChangeText={setTeamB} style={styles.input} />
        <Text style={styles.inputTitle}>{t("settings.setsToWin")}</Text>
        <TextInput
          placeholder={t("settings.setsToWin")}
          value={String(setsToWin)}
          onChangeText={(text) => { const v = parseInt(text, 10); if (!isNaN(v) && v > 0) setSetsToWin(v); }}
          keyboardType="numeric"
          style={styles.input}
        />
        <Text style={styles.inputTitle}>{t("settings.gamesToWin")}</Text>
        <TextInput
          placeholder={t("settings.gamesToWin")}
          value={String(gamesToWinSet)}
          onChangeText={(text) => { const v = parseInt(text, 10); if (!isNaN(v) && v > 0) setGamesToWinSet(v); }}
          keyboardType="numeric"
          style={styles.input}
        />
        <View style={{ flexDirection: "row", alignItems: "center", marginVertical: 10 }}>
          <Text style={[styles.inputTitle, { flex: 1 }]}>{t("settings.enableTieBreak")}</Text>
          <TouchableOpacity
            onPress={() => setTieBreakEnabled(!tieBreakEnabled)}
            style={{ width: 20, height: 20, borderWidth: 1, borderColor: c.text, backgroundColor: tieBreakEnabled ? "green" : c.input }}
          />
        </View>
      </SettingsModal>

      <Modal statusBarTranslucent navigationBarTranslucent visible={!!matchWinner} transparent animationType="fade">
        <Pressable style={styles.winOverlay} onPress={() => setMatchWinner(null)}>
          <Pressable style={styles.winBox} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.winTitle}>{t("tennis.matchOver")}</Text>
            <Text style={styles.winName}>{t("tennis.winner", { name: matchWinner === "A" ? teamA : teamB })}</Text>
            <TouchableOpacity style={styles.newGameBtn} onPress={() => { resetMatch(); setMatchWinner(null); }}>
              <Text style={styles.newGameText}>{t("common.newGame")}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setMatchWinner(null)}>
              <Text style={styles.closeText}>{t("common.close")}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      <ScoreHeader
        icon={<MaterialIcons name="sports-tennis" size={26} color={c.scoreText} />}
        onMenu={() => setShowModal(true)}
      />

      <View style={[styles.scoresWrapper, isLandscape && styles.scoresWrapperLandscape, isFlipped && flippedRow]}>
        <TeamPanel
          side="A"
          isLandscape={isLandscape}
          flipped={isFlipped}
          title={<Text style={[styles.teamName, isLandscape && styles.teamNameLandscape]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{teamA}</Text>}
          score={
            <TouchableOpacity onPress={() => handlePoint("A")} onLongPress={zoom.open} delayLongPress={ZOOM_LONG_PRESS_MS} accessibilityHint={t("zoom.hint")} style={!isLandscape && styles.scoreContainer}>
              <Text style={[styles.score, { fontSize: scoreFont }]} numberOfLines={1} adjustsFontSizeToFit>{scoreA}</Text>
            </TouchableOpacity>
          }
          meta={<View style={styles.infoRow}><Text style={[styles.sets, isLandscape && styles.setsLandscape]}>{t("tennis.games", { count: gamesA })}</Text><InfoTip text={t("info.games_tennis")} testID="info-games" /></View>}
          actions={
            <TouchableOpacity style={styles.eraseBtn} onPress={() => handleErase("A")}>
              <MaterialCommunityIcons name="eraser" size={22} color={c.scoreMuted} />
            </TouchableOpacity>
          }
        />
        {isLandscape && history}
        <TeamPanel
          side="B"
          isLandscape={isLandscape}
          flipped={isFlipped}
          title={<Text style={[styles.teamName, isLandscape && styles.teamNameLandscape]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{teamB}</Text>}
          score={
            <TouchableOpacity onPress={() => handlePoint("B")} onLongPress={zoom.open} delayLongPress={ZOOM_LONG_PRESS_MS} accessibilityHint={t("zoom.hint")} style={!isLandscape && styles.scoreContainer}>
              <Text style={[styles.score, { fontSize: scoreFont }]} numberOfLines={1} adjustsFontSizeToFit>{scoreB}</Text>
            </TouchableOpacity>
          }
          meta={<Text style={[styles.sets, isLandscape && styles.setsLandscape]}>{t("tennis.games", { count: gamesB })}</Text>}
          actions={
            <TouchableOpacity style={styles.eraseBtn} onPress={() => handleErase("B")}>
              <MaterialCommunityIcons name="eraser" size={22} color={c.scoreMuted} />
            </TouchableOpacity>
          }
        />
      </View>

      {!isLandscape && history}
    </ScoreScreen>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    infoRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  container: { paddingHorizontal: 10, paddingBottom: 6, justifyContent: "space-between" },
  // Portrait: players stacked top / bottom. Landscape: side by side.
  scoresWrapper: {
    flexDirection: "column",
    justifyContent: "space-around",
    alignItems: "stretch",
    gap: 10,
    flex: 1,
  },
  scoresWrapperLandscape: { flexDirection: "row", alignItems: "stretch", gap: 16, paddingBottom: 8 },
  teamName: { fontSize: 24, fontWeight: "bold", color: c.scoreText, marginBottom: 10 },
  teamNameLandscape: { marginBottom: 0 },
  scoreContainer: { justifyContent: "center", alignItems: "center" },
  score: { color: c.scoreText, fontWeight: "bold" },
  sets: { fontSize: 20, color: c.scoreText, marginTop: 10 },
  setsLandscape: { marginTop: 0 },
  eraseBtn: {
    marginTop: 12,
    padding: 8,
    backgroundColor: c.subtle,
    borderRadius: 16,
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  inputTitle: { fontSize: 18, color: c.text, marginBottom: 2, marginTop: 2, textAlign: "center" },
  input: { color: c.text, backgroundColor: c.input, padding: 10, borderRadius: 6, marginBottom: 10 },
  historyBox: { paddingBottom: 10, paddingHorizontal: 20 },
  historyBoxLandscape: { alignSelf: "center", paddingBottom: 0, paddingHorizontal: 0 },
  historyRow: { color: c.scoreText, fontSize: 16, marginVertical: 2, fontFamily: "monospace" },
  winOverlay: { flex: 1, backgroundColor: c.overlay, justifyContent: "center", alignItems: "center" },
  winBox: { backgroundColor: c.surface, padding: 30, borderRadius: 16, width: "80%", alignItems: "center" },
  winTitle: { fontSize: 26, color: c.text, fontWeight: "bold", marginBottom: 10, textAlign: "center" },
  winName: { fontSize: 22, color: "#4caf50", fontWeight: "bold", marginBottom: 24, textAlign: "center" },
  newGameBtn: { backgroundColor: "#4caf50", paddingVertical: 12, paddingHorizontal: 30, borderRadius: 10, marginBottom: 12, width: "100%", alignItems: "center" },
  newGameText: { color: c.onAccent, fontSize: 18, fontWeight: "bold" },
  closeText: { color: c.muted, fontSize: 16, textDecorationLine: "underline" },
});
