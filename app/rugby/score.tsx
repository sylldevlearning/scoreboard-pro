import { useState, useEffect, useCallback, useMemo } from "react";
import { useKeepAwake } from "expo-keep-awake";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from "react-native";
import { useAudioPlayer } from "expo-audio";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { usePersistedScore } from "@/hooks/usePersistedScore";
import { useConfirmLeave } from "@/hooks/useConfirmLeave";
import { useFlippedLayout, flippedRow } from "@/hooks/useFlippedLayout";
import { useScoreLayout } from "@/hooks/useScoreLayout";
import { useGameTimer, type TimerSnapshot } from "@/hooks/useGameTimer";
import { useCardManager } from "@/hooks/useCardManager";
import type { Card, CardTypeConfig } from "@/hooks/useCardManager";
import CardTracker from "@/components/CardTracker";
import CardActionButtons from "@/components/CardActionButtons";
import ResumeModal from "@/components/ResumeModal";
import SettingsModal from "@/components/SettingsModal";
import ScoreScreen from "@/components/ScoreScreen";
import ScoreHeader from "@/components/ScoreHeader";
import GameClock from "@/components/GameClock";
import TeamPanel from "@/components/TeamPanel";
import { applyScoreDelta } from "@/utils/scoring/common";
import { t } from "@/i18n";
import { useTheme, useThemedStyles, type Theme } from "@/theme";
import { useEndWarning } from "@/hooks/useEndWarning";
import { HALVES, countUpSeconds } from "@/utils/matchClock";
import ScoreZoom from "@/components/ScoreZoom";
import { useScoreZoom } from "@/hooks/useScoreZoom";
import SportTutorial from "@/components/SportTutorial";
import { useSportTutorial } from "@/hooks/useSportTutorial";

const rugbyCards = (): CardTypeConfig[] => [
  { type: "yellow", label: t("cards.yellowSinBin"), emoji: "🟨", color: "#f1c40f", penaltySeconds: 600 },
  { type: "red", label: t("cards.red"), emoji: "🟥", color: "#e74c3c" },
];

type RugbySave = {
  scoreA: number; scoreB: number; teamA: string; teamB: string;
  // Optional: older saves only have the scores.
  timer?: TimerSnapshot; cards?: Card[];
  /** Half under way (1 or 2), 0 before kick-off. */
  period?: number;
};

export default function RugbyScore() {
  const styles = useThemedStyles(makeStyles);
  const c = useTheme();
  // Keep the screen on for the whole match; released when leaving the screen.
  useKeepAwake();
  const RUGBY_CARDS = useMemo(rugbyCards, []);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [teamA, setTeamA] = useState(() => t("common.teamA"));
  const [teamB, setTeamB] = useState(() => t("common.teamB"));
  const [showModal, setShowModal] = useState(false);
  const [halfDuration, setHalfDuration] = useState(40);
  // Half under way (1, 2); 0 before kick-off. The clock counts up across them.
  const [period, setPeriod] = useState(0);
  const [isTraining, setIsTraining] = useState(true);
  const [playersPerTeam, setPlayersPerTeam] = useState(15);
  const buzzer = useAudioPlayer(require("../../assets/buzzer.mp3"));

  const { save, resume: resumeSave, clear: clearSave, hasSavedScore, isLoaded } = usePersistedScore<RugbySave>("rugby");

  const playBuzz = useCallback(async () => {
    try {
      await buzzer.seekTo(0);
      buzzer.play();
    } catch (e) {
      if (__DEV__) console.warn("Buzzer error:", e);
    }
  }, [buzzer]);

  const {
    timeLeft, isRunning: isHalfRunning, start: startHalfTimer, resume: resumeTimer, stop: pauseTimer,
    reset: resetTimer, getSnapshot: getTimerSnapshot, restore: restoreTimer,
  } = useGameTimer(playBuzz);

  // Added time: counted apart from the match clock, which it never changes.
  // One short vibration 10 s before the end of the period (clock running only).
  useEndWarning(timeLeft, isHalfRunning);

  // The clock is shown (and gets the biggest digits) unless the match clock is off.
  const hasClock = isTraining || isHalfRunning || timeLeft > 0 || period > 0;
  const { isLandscape, scoreFont, clockFont } = useScoreLayout({ hasClock, hasStoppage: false });
  // Phone turned 180° towards the players: swap the teams to keep them on the same physical side.
  const isFlipped = useFlippedLayout(isLandscape);
  // Long press on a score: both scores full screen for a few seconds.
  const zoom = useScoreZoom();
  // First time this sport is opened: its tutorial (again from the ☰ menu).
  const tutorial = useSportTutorial("rugby");

  const { cards, addCard, resetCards, restoreCards, getPlayersOnField } = useCardManager(isHalfRunning);

  useEffect(() => {
    if (!isLoaded) return;
    // timeLeft and the sin-bin timers change every second while the clock
    // runs: the save is at most ~1 s behind, and flushed when backgrounded.
    save({ scoreA, scoreB, teamA, teamB, timer: getTimerSnapshot(), cards, period });
  }, [scoreA, scoreB, teamA, teamB, timeLeft, isHalfRunning, cards, period, isLoaded, save, getTimerSnapshot]);

  const handleResume = useCallback(() => {
    const data = resumeSave();
    if (!data) return;
    setScoreA(data.scoreA); setScoreB(data.scoreB);
    setTeamA(data.teamA); setTeamB(data.teamB);
    // Clock restored paused (▶ goes on from there); the sin-bin timers go on with it.
    if (data.timer) restoreTimer(data.timer);
    // Older saves have no half number: a started clock was the 1st half.
    setPeriod(data.period ?? (data.timer && data.timer.durationMs > 0 ? 1 : 0));
    if (data.cards) restoreCards(data.cards);
  }, [resumeSave, restoreTimer, restoreCards]);

  const resetScores = useCallback(() => {
    setPeriod(0);
    setScoreA(0);
    setScoreB(0);
    resetTimer();
    resetCards();
  }, [resetTimer, resetCards]);

  const handleAddCard = useCallback((team: "A" | "B", cardType: string) => {
    const cfg = RUGBY_CARDS.find((c) => c.type === cardType);
    addCard(team, cardType, cfg?.penaltySeconds);
  }, [addCard, RUGBY_CARDS]);

  const handleScore = useCallback((team: "A" | "B", delta: number) => {
    if (team === "A") setScoreA((s) => applyScoreDelta(s, delta));
    else setScoreB((s) => applyScoreDelta(s, delta));
  }, []);

  // Android back button: confirm before leaving a match in progress.
  useConfirmLeave(scoreA > 0 || scoreB > 0 || isHalfRunning || timeLeft > 0 || period > 0);

  // Length of the half under way (the one it started with), else the setting.
  const halfSeconds = getTimerSnapshot().durationMs / 1000 || halfDuration * 60;
  const halfOver = period > 0 && !isHalfRunning && timeLeft === 0;
  const canStartHalf = isTraining && (period === 0 || (halfOver && period < HALVES));
  const startNextHalf = () => {
    setPeriod((p) => p + 1);
    startHalfTimer(halfDuration);
  };
  // No added time in rugby: the clock is paused (⏸) during stoppages.
  // ▶ resumes it, or kicks off the next half once the previous one is over.
  const onClockToggle = isHalfRunning ? pauseTimer : timeLeft > 0 ? resumeTimer : canStartHalf ? startNextHalf : undefined;

  const clock = hasClock ? (
    <GameClock
      seconds={countUpSeconds(period, halfSeconds, timeLeft)}
      info={t("info.clock_rugby")}
      fontSize={clockFont}
      running={isHalfRunning}
      paused={!isHalfRunning && timeLeft > 0}
      // ⏸ pauses; ▶ resumes a paused / restored clock, or starts a new period.
      onToggle={onClockToggle}
    />
  ) : null;

  return (
    <ScoreScreen>
      <ScoreZoom visible={zoom.visible} onClose={zoom.close} scores={[scoreA, scoreB]} isLandscape={isLandscape} flipped={isFlipped} />
      <SportTutorial sport="rugby" visible={tutorial.visible} onClose={tutorial.close} />
      <ResumeModal visible={hasSavedScore} onResume={handleResume} onDiscard={clearSave} />

      <SettingsModal onTutorial={tutorial.replay} visible={showModal} onClose={() => setShowModal(false)} onReset={resetScores}>
        <TextInput placeholder={t("common.teamAName")} value={teamA} onChangeText={setTeamA} style={styles.input} />
        <TextInput placeholder={t("common.teamBName")} value={teamB} onChangeText={setTeamB} style={styles.input} />
        <Text style={styles.inputTitle}>{t("settings.halfDuration")}</Text>
        <TextInput
          placeholder={t("settings.halfDuration")}
          value={halfDuration.toString()}
          onChangeText={(t) => { const v = parseInt(t, 10); if (!isNaN(v) && v > 0) setHalfDuration(v); }}
          style={styles.input}
          keyboardType="numeric"
        />
        <TouchableOpacity style={styles.switchBtn} onPress={() => setIsTraining((v) => !v)}>
          <Text style={styles.switchText}>{t("settings.matchMode", { value: isTraining ? "✅" : "❌" })}</Text>
        </TouchableOpacity>
        <Text style={styles.inputTitle}>{t("settings.playersPerTeam")}</Text>
        <TextInput
          value={playersPerTeam.toString()}
          onChangeText={(t) => { const v = parseInt(t, 10); if (!isNaN(v) && v > 0) setPlayersPerTeam(v); }}
          style={styles.input}
          keyboardType="numeric"
        />
      </SettingsModal>

      {/* Clock: in the header band in landscape, its own band in portrait. */}
      <ScoreHeader
        icon={<MaterialCommunityIcons name="rugby" size={26} color={c.scoreText} />}
        onMenu={() => setShowModal(true)}
        center={isLandscape ? clock : null}
      />
      {!isLandscape && clock}

      {/* Teams */}
      <View style={[styles.teamsRow, isLandscape && styles.teamsRowLandscape, isFlipped && flippedRow]}>
        {([["A", teamA, scoreA], ["B", teamB, scoreB]] as const).map(([team, name, score]) => (
          <TeamPanel
            key={team}
            side={team}
            isLandscape={isLandscape}
            flipped={isFlipped}
            title={<Text style={styles.teamName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{name}</Text>}
            info={
              <>
                <Text style={styles.playerCount}>👤 {getPlayersOnField(team, playersPerTeam)}/{playersPerTeam}</Text>
                <CardTracker team={team} cards={cards} cardTypes={RUGBY_CARDS} />
              </>
            }
            scoreAside={
              <TouchableOpacity onPress={() => handleScore(team, -1)}>
                <MaterialCommunityIcons name="eraser" size={28} color={c.scoreText} />
              </TouchableOpacity>
            }
            score={<Text style={[styles.score, { fontSize: scoreFont }]} numberOfLines={1} adjustsFontSizeToFit onLongPress={zoom.open} accessibilityHint={t("zoom.hint")}>{score}</Text>}
            actions={
              <>
                {/* buttons in a row in portrait, a 2-column grid in landscape */}
                <View style={[styles.row, isLandscape && styles.grid]}>
                  <TouchableOpacity onPress={() => handleScore(team, 2)}><Text style={styles.btn}>+2</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => handleScore(team, 3)}><Text style={styles.btn}>+3</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => handleScore(team, 5)}><Text style={styles.btn}>+5</Text></TouchableOpacity>
                </View>
                <CardActionButtons team={team} teamName={name} cardTypes={RUGBY_CARDS} onAddCard={handleAddCard} />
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
  score: { color: c.scoreText, fontWeight: "bold" },
  row: { flexDirection: "row", gap: 20 },
  grid: { flexWrap: "wrap", justifyContent: "center", gap: 10, maxWidth: 140 },
  btn: { fontSize: 20, color: c.text, backgroundColor: c.control, paddingVertical: 12, paddingHorizontal: 10, borderRadius: 8 },
  playerCount: { fontSize: 13, color: c.scoreMuted, fontWeight: "600" },
  inputTitle: { fontSize: 12, color: c.text, marginBottom: 2, textAlign: "center" },
  input: { backgroundColor: c.input, color: c.text, padding: 10, borderRadius: 6, marginBottom: 10 },
  switchBtn: { padding: 10, backgroundColor: c.control, borderRadius: 6, marginBottom: 10 },
  switchText: { color: c.text, textAlign: "center" },
});
