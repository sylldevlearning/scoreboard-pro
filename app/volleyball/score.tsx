import { useState, useEffect, useCallback, useMemo } from "react";
import { useKeepAwake } from "expo-keep-awake";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Pressable,
} from "react-native";
import { useAudioPlayer } from "expo-audio";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import { usePersistedScore } from "@/hooks/usePersistedScore";
import { useConfirmLeave } from "@/hooks/useConfirmLeave";
import { useFlippedLayout, flippedRow } from "@/hooks/useFlippedLayout";
import { useScoreLayout } from "@/hooks/useScoreLayout";
import { useCardManager } from "@/hooks/useCardManager";
import { useGameTimer, type TimerSnapshot } from "@/hooks/useGameTimer";
import type { Card, CardTypeConfig } from "@/hooks/useCardManager";
import CardTracker from "@/components/CardTracker";
import CardActionButtons from "@/components/CardActionButtons";
import ResumeModal from "@/components/ResumeModal";
import SettingsModal from "@/components/SettingsModal";
import ScoreScreen from "@/components/ScoreScreen";
import ScoreHeader from "@/components/ScoreHeader";
import TeamPanel from "@/components/TeamPanel";
import { getSetTarget, isMatchWon, isSetWon } from "@/utils/scoring/volleyball";
import { t } from "@/i18n";
import { useTheme, useThemedStyles, type Theme } from "@/theme";
import ScoreZoom from "@/components/ScoreZoom";
import { useScoreZoom } from "@/hooks/useScoreZoom";
import SportTutorial from "@/components/SportTutorial";
import InfoTip from "@/components/InfoTip";
import { useSportTutorial } from "@/hooks/useSportTutorial";

/** Hold a score this long to show it full screen (a tap still scores). */
const ZOOM_LONG_PRESS_MS = 500;

const volleyballCards = (): CardTypeConfig[] => [
  { type: "yellow", label: t("cards.volleyWarning"), emoji: "🟨", color: "#f1c40f" },
  { type: "red", label: t("cards.volleyPenalty"), emoji: "🟥", color: "#e74c3c" },
  { type: "red_yellow", label: t("cards.volleyExpulsion"), emoji: "🟥🟨", color: "#e67e22" },
];

type VolleyballSave = {
  scoreA: number; scoreB: number;
  setsA: number; setsB: number;
  timeoutsA: number; timeoutsB: number;
  teamA: string; teamB: string;
  setsHistory: string[];
  nbSetsToWin?: number; tieBreakEnabled?: boolean; startScore?: number;
  cards?: Card[];
  timeout?: TimerSnapshot;
};

const TIMEOUT_MINUTES = 0.5;

export default function VolleyballScore() {
  const styles = useThemedStyles(makeStyles);
  const c = useTheme();
  // Keep the screen on for the whole match; released when leaving the screen.
  useKeepAwake();
  const VOLLEYBALL_CARDS = useMemo(volleyballCards, []);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [startScore, setStartScore] = useState(0);
  const [teamA, setTeamA] = useState(() => t("common.teamA"));
  const [teamB, setTeamB] = useState(() => t("common.teamB"));
  const [showModal, setShowModal] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [matchWinner, setMatchWinner] = useState<string | null>(null);
  const [timeoutsA, setTimeoutsA] = useState(2);
  const [timeoutsB, setTimeoutsB] = useState(2);
  const [setsA, setSetsA] = useState(0);
  const [setsB, setSetsB] = useState(0);
  const [setsHistory, setSetsHistory] = useState<string[]>([]);
  const [resultatSets, setResultatSets] = useState<string[]>([]);
  const [nbSetsToWin, setNbSetsToWin] = useState(3);
  const [tieBreakEnabled, setTieBreakEnabled] = useState(true);

  const { save, resume: resumeSave, clear: clearSave, hasSavedScore, isLoaded } = usePersistedScore<VolleyballSave>("volleyball");
  const buzzer = useAudioPlayer(require("../../assets/buzzer.mp3"));

  const playBuzz = useCallback(async () => {
    try {
      await buzzer.seekTo(0);
      buzzer.play();
    } catch (e) {
      if (__DEV__) console.warn("Buzzer error:", e);
    }
  }, [buzzer]);

  // 30 s timeout: same wall-clock countdown as the match clock; buzzer at the end.
  const {
    timeLeft: timeoutLeft, isRunning: isTimeout, start: startTimeoutClock,
    resume: resumeTimeoutClock, reset: resetTimeoutClock,
    getSnapshot: getTimeoutSnapshot, restore: restoreTimeoutClock,
  } = useGameTimer(playBuzz);

  const { cards, addCard, resetCards, restoreCards } = useCardManager();
  const { isLandscape, scoreFont } = useScoreLayout();
  // Phone turned 180° towards the players: swap the teams to keep them on the same physical side.
  const isFlipped = useFlippedLayout(isLandscape);
  // Long press on a score: both scores full screen for a few seconds.
  const zoom = useScoreZoom();
  // First time this sport is opened: its tutorial (again from the ☰ menu).
  const tutorial = useSportTutorial("volleyball");

  useEffect(() => {
    if (!isLoaded) return;
    save({
      scoreA, scoreB, setsA, setsB, timeoutsA, timeoutsB, teamA, teamB, setsHistory,
      nbSetsToWin, tieBreakEnabled, startScore, cards, timeout: getTimeoutSnapshot(),
    });
  }, [
    scoreA, scoreB, setsA, setsB, timeoutsA, timeoutsB, teamA, teamB, setsHistory,
    nbSetsToWin, tieBreakEnabled, startScore, cards, timeoutLeft, isTimeout,
    isLoaded, save, getTimeoutSnapshot,
  ]);

  const isMatchOver = isMatchWon(setsA, setsB, nbSetsToWin);

  const handleResume = useCallback(() => {
    const data = resumeSave();
    if (!data) return;
    setScoreA(data.scoreA); setScoreB(data.scoreB);
    setSetsA(data.setsA); setSetsB(data.setsB);
    setTimeoutsA(data.timeoutsA); setTimeoutsB(data.timeoutsB);
    setTeamA(data.teamA); setTeamB(data.teamB);
    setSetsHistory(data.setsHistory);
    // Older saves don't have the match settings: keep the current ones.
    if (data.nbSetsToWin !== undefined) setNbSetsToWin(data.nbSetsToWin);
    if (data.tieBreakEnabled !== undefined) setTieBreakEnabled(data.tieBreakEnabled);
    if (data.startScore !== undefined) setStartScore(data.startScore);
    if (data.cards) restoreCards(data.cards);
    // A timeout in progress goes on with the time it had left.
    if (data.timeout) {
      restoreTimeoutClock(data.timeout);
      resumeTimeoutClock();
    }
  }, [resumeSave, restoreCards, restoreTimeoutClock, resumeTimeoutClock]);

  const startTimeout = useCallback((team: "A" | "B") => {
    if ((team === "A" && timeoutsA === 0) || (team === "B" && timeoutsB === 0)) return;
    // start() checks synchronously, so a double tap faster than the re-render
    // can't use two timeouts.
    if (!startTimeoutClock(TIMEOUT_MINUTES)) return;
    playBuzz();
    if (team === "A") setTimeoutsA((t) => t - 1);
    else setTimeoutsB((t) => t - 1);
  }, [playBuzz, startTimeoutClock, timeoutsA, timeoutsB]);

  const resetScores = useCallback(() => {
    resetTimeoutClock();
    setScoreA(startScore);
    setScoreB(startScore);
    setTimeoutsA(2);
    setTimeoutsB(2);
    setWinner(null);
    setMatchWinner(null);
    setSetsA(0);
    setSetsB(0);
    setSetsHistory([]);
    resetCards();
  }, [startScore, resetCards, resetTimeoutClock]);

  const handleScoreChange = useCallback((team: "A" | "B", delta: number) => {
    if (isMatchOver) return;
    const newScoreA = team === "A" ? scoreA + delta : scoreA;
    const newScoreB = team === "B" ? scoreB + delta : scoreB;
    setScoreA(newScoreA);
    setScoreB(newScoreB);

    const target = getSetTarget(setsA, setsB, nbSetsToWin, tieBreakEnabled);

    if (isSetWon(newScoreA, newScoreB, target)) {
      const wonByA = newScoreA > newScoreB;
      const newSetsA = wonByA ? setsA + 1 : setsA;
      const newSetsB = wonByA ? setsB : setsB + 1;

      setSetsHistory((prev) => [...prev, `${newScoreA}-${newScoreB}`]);
      setResultatSets(() => [`${newScoreA}-${newScoreB}`]);

      if (isMatchWon(newSetsA, newSetsB, nbSetsToWin)) {
        const winnerTeam = newSetsA >= nbSetsToWin ? teamA : teamB;
        setMatchWinner(t("volleyball.matchWon", { team: winnerTeam, score: `${newSetsA}-${newSetsB}` }));
      } else {
        setWinner(wonByA ? teamA : teamB);
      }

      setSetsA(newSetsA);
      setSetsB(newSetsB);
      setScoreA(startScore);
      setScoreB(startScore);
      setTimeoutsA(2);
      setTimeoutsB(2);
    }
  }, [isMatchOver, scoreA, scoreB, setsA, setsB, tieBreakEnabled, nbSetsToWin, teamA, teamB, startScore]);

  const handleAddCard = useCallback((team: "A" | "B", cardType: string) => {
    addCard(team, cardType);
    if (cardType === "red") {
      handleScoreChange(team === "A" ? "B" : "A", 1);
    }
  }, [addCard, handleScoreChange]);

  // Android back button: confirm before leaving a match in progress.
  useConfirmLeave(scoreA !== startScore || scoreB !== startScore || setsA > 0 || setsB > 0);

  return (
    <ScoreScreen>
      <ScoreZoom visible={zoom.visible} onClose={zoom.close} scores={[scoreA, scoreB]} isLandscape={isLandscape} flipped={isFlipped} />
      <SportTutorial sport="volleyball" visible={tutorial.visible} onClose={tutorial.close} />
      <ResumeModal visible={hasSavedScore} onResume={handleResume} onDiscard={clearSave} />

      <SettingsModal onTutorial={tutorial.replay} visible={showModal} onClose={() => setShowModal(false)} onReset={resetScores}>
        <TextInput placeholder={t("common.teamAName")} value={teamA} onChangeText={setTeamA} style={styles.input} />
        <TextInput placeholder={t("common.teamBName")} value={teamB} onChangeText={setTeamB} style={styles.input} />
        <Text style={styles.inputTitle}>{t("settings.startScore")}</Text>
        <TextInput
          keyboardType="number-pad"
          value={String(startScore)}
          onChangeText={(text) => {
            const val = Number(text);
            setStartScore(val);
            setScoreA(val);
            setScoreB(val);
          }}
          style={styles.input}
        />
        <Text style={styles.inputTitle}>{t("settings.setsToWin")}</Text>
        <TextInput
          keyboardType="number-pad"
          value={String(nbSetsToWin)}
          onChangeText={(text) => setNbSetsToWin(Number(text))}
          style={styles.input}
        />
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
          <Text style={{ color: c.text, marginRight: 10 }}>{t("settings.autoTieBreak")}</Text>
          <TouchableOpacity
            style={{
              backgroundColor: tieBreakEnabled ? "#4caf50" : c.control,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 5,
            }}
            onPress={() => setTieBreakEnabled(!tieBreakEnabled)}
          >
            <Text style={{ color: tieBreakEnabled ? c.onAccent : c.text }}>{tieBreakEnabled ? t("common.yes") : t("common.no")}</Text>
          </TouchableOpacity>
        </View>
      </SettingsModal>

      {/* Modal fin de set */}
      <Modal statusBarTranslucent navigationBarTranslucent visible={!!winner} transparent animationType="fade">
        <Pressable style={styles.overlay} onPress={() => setWinner(null)}>
          <Pressable style={styles.resultBox} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.resultText}>{t("volleyball.setWon", { team: winner ?? "", score: resultatSets.join(" ") })}</Text>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Modal fin de match */}
      <Modal statusBarTranslucent navigationBarTranslucent visible={!!matchWinner} transparent animationType="fade">
        <Pressable style={styles.overlay} onPress={() => { setMatchWinner(null); resetScores(); }}>
          <Pressable style={styles.resultBox} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.resultText}>{matchWinner}</Text>
            <Text style={styles.setsRecap}>{setsHistory.join("  ")}</Text>
            <TouchableOpacity onPress={() => setMatchWinner(null)}>
              <Text style={styles.closeBtnText}>✅</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      <ScoreHeader
        icon={<FontAwesome5 name="volleyball-ball" size={24} color={c.scoreText} />}
        onMenu={() => setShowModal(true)}
      />

      {/* Timeout banner */}
      {isTimeout && (
        <View style={styles.timeoutBanner}>
          <Text style={styles.timeoutText}>{t("clock.timeoutBanner", { seconds: timeoutLeft })}</Text>
        </View>
      )}

      {/* Teams */}
      <View style={[styles.teamsRow, isLandscape && styles.teamsRowLandscape, isFlipped && flippedRow]}>
        {([
          ["A", teamA, scoreA, setsA, timeoutsA],
          ["B", teamB, scoreB, setsB, timeoutsB],
        ] as const).map(([team, name, score, sets, timeouts]) => (
          <TeamPanel
            key={team}
            side={team}
            isLandscape={isLandscape}
            flipped={isFlipped}
            title={<Text style={styles.teamName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{name}</Text>}
            info={<CardTracker team={team} cards={cards} cardTypes={VOLLEYBALL_CARDS} />}
            scoreAside={
              <TouchableOpacity onPress={() => handleScoreChange(team, -1)}>
                <MaterialCommunityIcons name="eraser" size={32} color={c.scoreText} />
              </TouchableOpacity>
            }
            score={
              <TouchableOpacity
                onPress={() => handleScoreChange(team, 1)}
                onLongPress={zoom.open}
                delayLongPress={ZOOM_LONG_PRESS_MS}
                accessibilityHint={t("zoom.hint")}
                style={!isLandscape && styles.scoreContainer}
              >
                <Text style={[styles.score, { fontSize: scoreFont }]} numberOfLines={1} adjustsFontSizeToFit>{score}</Text>
              </TouchableOpacity>
            }
            meta={<View style={styles.infoRow}><Text style={[styles.sets, isLandscape && styles.setsLandscape]}>{t("volleyball.sets", { count: sets })}</Text>{team === "A" && <InfoTip text={t("info.sets_volleyball")} testID="info-sets" />}</View>}
            actions={
              <>
                <TouchableOpacity
                  disabled={isTimeout}
                  style={isTimeout && styles.disabled}
                  onPress={() => startTimeout(team)}
                >
                  <Text style={styles.undo}>{t("clock.timeoutButton", { count: timeouts })}</Text>
                </TouchableOpacity>
                <CardActionButtons
                  team={team}
                  teamName={name}
                  cardTypes={VOLLEYBALL_CARDS}
                  onAddCard={handleAddCard}
                />
              </>
            }
          />
        ))}
      </View>
    </ScoreScreen>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    infoRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  timeoutBanner: {
    backgroundColor: "rgba(255,200,0,0.15)",
    paddingVertical: 4,
    alignItems: "center",
  },
  timeoutText: { color: c.scoreText, fontSize: 18, fontWeight: "bold" },
  // Portrait: teams stacked top / bottom. Landscape: side by side.
  teamsRow: {
    flex: 1,
    flexDirection: "column",
    justifyContent: "space-around",
    alignItems: "stretch",
    gap: 10,
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  teamsRowLandscape: { flexDirection: "row", alignItems: "stretch", gap: 24, paddingHorizontal: 16, paddingBottom: 8 },
  teamName: { fontSize: 24, fontWeight: "bold", color: c.scoreText },
  scoreContainer: { flexGrow: 1, justifyContent: "center" },
  score: { color: c.scoreText, fontWeight: "bold" },
  undo: { fontSize: 28, color: c.scoreText },
  disabled: { opacity: 0.4 },
  sets: { fontSize: 20, color: c.scoreText, marginBottom: 10 },
  setsLandscape: { marginBottom: 0 },
  inputTitle: { fontSize: 12, color: c.text, marginBottom: 2, textAlign: "center" },
  input: { backgroundColor: c.input, color: c.text, padding: 10, borderRadius: 6, marginBottom: 10 },
  overlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: "center",
    alignItems: "center",
  },
  resultBox: {
    backgroundColor: c.surface,
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
  },
  resultText: { color: c.text, fontSize: 24, marginBottom: 10 },
  setsRecap: { color: c.muted, fontSize: 20, textAlign: "center", marginBottom: 10 },
  closeBtnText: { fontSize: 24, color: c.text },
});
