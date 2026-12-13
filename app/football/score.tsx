import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useKeepAwake } from "expo-keep-awake";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Vibration,
} from "react-native";
import { useAudioPlayer } from "expo-audio";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Ionicons from "@expo/vector-icons/Ionicons";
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
import { shouldAddAutoRed } from "@/utils/scoring/football";
import { t } from "@/i18n";
import { useTheme, useThemedStyles, type Theme } from "@/theme";
import StoppageTime from "@/components/StoppageTime";
import { useStoppageTime } from "@/hooks/useStoppageTime";
import { useEndWarning } from "@/hooks/useEndWarning";
import { HALVES, countUpSeconds } from "@/utils/matchClock";
import ScoreZoom from "@/components/ScoreZoom";
import { useScoreZoom } from "@/hooks/useScoreZoom";
import SportTutorial from "@/components/SportTutorial";
import { useSportTutorial } from "@/hooks/useSportTutorial";

/** Hold a score this long to show it full screen (a tap still scores). */
const ZOOM_LONG_PRESS_MS = 500;

/** End of the added time: vibration, and the clock blinks red this long. */
export const PERIOD_END_ALERT_MS = 5000;
const PERIOD_END_VIBRATION = [0, 500, 200, 500];

const footballCards = (): CardTypeConfig[] => [
  { type: "yellow", label: t("cards.yellow"), emoji: "🟨", color: "#f1c40f" },
  { type: "red", label: t("cards.red"), emoji: "🟥", color: "#e74c3c" },
];

type FootballSave = {
  scoreA: number; scoreB: number; teamA: string; teamB: string;
  // Optional: older saves only have the scores.
  timer?: TimerSnapshot; cards?: Card[];
  /** Half under way (1 or 2), 0 before kick-off. */
  period?: number;
};

export default function FootballScore() {
  const styles = useThemedStyles(makeStyles);
  const c = useTheme();
  // Keep the screen on for the whole match; released when leaving the screen.
  useKeepAwake();
  const FOOTBALL_CARDS = useMemo(footballCards, []);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [teamA, setTeamA] = useState(() => t("common.teamA"));
  const [teamB, setTeamB] = useState(() => t("common.teamB"));
  const [showModal, setShowModal] = useState(false);
  const [halfDuration, setHalfDuration] = useState(45);
  const [isTraining, setIsTraining] = useState(true);
  // Half under way (1, 2); 0 before kick-off. The clock counts up across them.
  const [period, setPeriod] = useState(0);
  // End of the added time: the clock blinks red for a few seconds.
  const [periodEndAlert, setPeriodEndAlert] = useState(false);
  const alertTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(alertTimer.current), []);
  const buzzer = useAudioPlayer(require("../../assets/buzzer.mp3"));

  const { save, resume: resumeSave, clear: clearSave, hasSavedScore, isLoaded } = usePersistedScore<FootballSave>("football");

  const playBuzz = useCallback(async () => {
    try {
      await buzzer.seekTo(0);
      buzzer.play();
    } catch (e) {
      if (__DEV__) console.warn("Buzzer error:", e);
    }
  }, [buzzer]);

  // End of the added time (or of the half when none was added): the period is over.
  const onPeriodEnd = useCallback(() => {
    Vibration.vibrate(PERIOD_END_VIBRATION);
    playBuzz();
    clearTimeout(alertTimer.current);
    setPeriodEndAlert(true);
    alertTimer.current = setTimeout(() => setPeriodEndAlert(false), PERIOD_END_ALERT_MS);
  }, [playBuzz]);

  // Added time: counted apart from the match clock, which it never changes.
  const stoppage = useStoppageTime("football", { onCountdownEnd: onPeriodEnd });

  // The half timer counts the half's time down; shown counting up (0 → 45 → 90).
  // At 45:00 / 90:00 it stops and the added time counts down.
  const startCountdown = stoppage.startCountdown;
  const {
    timeLeft, isRunning: isHalfRunning, start: startHalfTimer, resume: resumeTimer, stop: pauseTimer,
    reset: resetTimer, getSnapshot: getTimerSnapshot, restore: restoreTimer,
  } = useGameTimer(startCountdown);

  // One short vibration 10 s before 45:00 / 90:00 (clock running only).
  useEndWarning(timeLeft, isHalfRunning);

  // The clock is shown (and gets the biggest digits) unless the match clock is off.
  const hasClock = isTraining || isHalfRunning || timeLeft > 0 || period > 0;
  const { isLandscape, scoreFont, clockFont } = useScoreLayout({ hasClock });
  // Phone turned 180° towards the players: swap the teams to keep them on the same physical side.
  const isFlipped = useFlippedLayout(isLandscape);
  // Long press on a score: both scores full screen for a few seconds.
  const zoom = useScoreZoom();
  // First time this sport is opened: its tutorial (again from the ☰ menu).
  const tutorial = useSportTutorial("football");

  const { cards, addCard, getCardCount, resetCards, restoreCards } = useCardManager();

  useEffect(() => {
    if (!isLoaded) return;
    // timeLeft changes every second while the clock runs: the saved clock is
    // at most ~1 s behind, and the save is flushed when the app is backgrounded.
    save({ scoreA, scoreB, teamA, teamB, timer: getTimerSnapshot(), cards, period });
  }, [scoreA, scoreB, teamA, teamB, timeLeft, isHalfRunning, cards, period, isLoaded, save, getTimerSnapshot]);

  const handleResume = useCallback(() => {
    const data = resumeSave();
    if (!data) return;
    setScoreA(data.scoreA); setScoreB(data.scoreB);
    setTeamA(data.teamA); setTeamB(data.teamB);
    // Clock restored paused: ▶ goes on from there.
    if (data.timer) restoreTimer(data.timer);
    // Older saves have no half number: a started clock was the 1st half.
    setPeriod(data.period ?? (data.timer && data.timer.durationMs > 0 ? 1 : 0));
    if (data.cards) restoreCards(data.cards);
  }, [resumeSave, restoreTimer, restoreCards]);

  const resetScores = useCallback(() => {
    stoppage.reset();
    setPeriod(0);
    setPeriodEndAlert(false);
    setScoreA(0);
    setScoreB(0);
    resetTimer();
    resetCards();
  }, [resetTimer, resetCards, stoppage.reset]);

  const handleAddCard = useCallback((team: "A" | "B", cardType: string) => {
    const yellowsBefore = getCardCount(team, "yellow");
    addCard(team, cardType);
    if (shouldAddAutoRed(cardType, yellowsBefore)) {
      addCard(team, "red");
    }
  }, [addCard, getCardCount]);

  const handleScore = useCallback((team: "A" | "B", delta: number) => {
    if (team === "A") setScoreA((s) => applyScoreDelta(s, delta));
    else setScoreB((s) => applyScoreDelta(s, delta));
  }, []);

  // Android back button: confirm before leaving a match in progress.
  useConfirmLeave(scoreA > 0 || scoreB > 0 || isHalfRunning || timeLeft > 0 || period > 0);

  // Length of the half under way (the one it started with), else the setting.
  const halfSeconds = getTimerSnapshot().durationMs / 1000 || halfDuration * 60;
  const halfOver = period > 0 && !isHalfRunning && timeLeft === 0;
  const canStartHalf = isTraining && !stoppage.countingDown && (period === 0 || (halfOver && period < HALVES));
  const startNextHalf = () => {
    stoppage.reset();
    setPeriodEndAlert(false);
    setPeriod((p) => p + 1);
    startHalfTimer(halfDuration);
  };
  // ⏸ / ▶: the added-time countdown at the end of a half, else the clock;
  // ▶ also kicks off the next half once the previous one is over.
  const onClockToggle = stoppage.countingDown
    ? stoppage.toggleCountdown
    : isHalfRunning
      ? pauseTimer
      : timeLeft > 0
        ? resumeTimer
        : canStartHalf
          ? startNextHalf
          : undefined;

  const clock = hasClock ? (
    <GameClock
      seconds={countUpSeconds(period, halfSeconds, timeLeft)}
      alert={periodEndAlert}
      info={t("info.clock_football")}
      fontSize={clockFont}
      extraBelow={!isLandscape}
      extra={
        <StoppageTime
          seconds={stoppage.seconds}
          running={stoppage.running}
          onToggle={stoppage.toggle}
          onReset={stoppage.reset}
          clockFont={clockFont}
          countingDown={stoppage.countingDown}
          info={t("info.stoppage_football")}
        />
      }
      running={isHalfRunning || stoppage.countdownRunning}
      paused={(!isHalfRunning && timeLeft > 0) || (stoppage.countingDown && !stoppage.countdownRunning)}
      onToggle={onClockToggle}
    />
  ) : null;

  return (
    <ScoreScreen>
      <ScoreZoom visible={zoom.visible} onClose={zoom.close} scores={[scoreA, scoreB]} isLandscape={isLandscape} flipped={isFlipped} />
      <SportTutorial sport="football" visible={tutorial.visible} onClose={tutorial.close} />
      <ResumeModal visible={hasSavedScore} onResume={handleResume} onDiscard={() => { clearSave(); stoppage.reset(); }} />

      <SettingsModal onTutorial={tutorial.replay} visible={showModal} onClose={() => setShowModal(false)} onReset={resetScores}>
        <TextInput placeholder={t("common.teamAName")} value={teamA} onChangeText={setTeamA} style={styles.input} />
        <TextInput placeholder={t("common.teamBName")} value={teamB} onChangeText={setTeamB} style={styles.input} />
        <Text style={styles.inputTitle}>{t("settings.halfDuration")}</Text>
        <TextInput
          placeholder={t("settings.halfDuration")}
          value={halfDuration.toString()}
          onChangeText={(t) => setHalfDuration(Number(t))}
          style={styles.input}
          keyboardType="numeric"
        />
        <TouchableOpacity style={styles.switchBtn} onPress={() => setIsTraining((v) => !v)}>
          <Text style={styles.switchText}>{t("settings.matchMode", { value: isTraining ? "✅" : "❌" })}</Text>
        </TouchableOpacity>
      </SettingsModal>

      {/* Clock: in the header band in landscape, its own band in portrait. */}
      <ScoreHeader
        icon={<Ionicons name="football" size={26} color={c.scoreText} />}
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
            info={<CardTracker team={team} cards={cards} cardTypes={FOOTBALL_CARDS} />}
            scoreAside={
              <TouchableOpacity onPress={() => handleScore(team, -1)}>
                <MaterialCommunityIcons name="eraser" size={32} color={c.scoreText} />
              </TouchableOpacity>
            }
            score={
              <TouchableOpacity onPress={() => handleScore(team, 1)} onLongPress={zoom.open} delayLongPress={ZOOM_LONG_PRESS_MS} accessibilityHint={t("zoom.hint")}>
                <Text style={[styles.score, { fontSize: scoreFont }]} numberOfLines={1} adjustsFontSizeToFit>{score}</Text>
              </TouchableOpacity>
            }
            actions={<CardActionButtons team={team} teamName={name} cardTypes={FOOTBALL_CARDS} onAddCard={handleAddCard} />}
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
  inputTitle: { fontSize: 12, color: c.text, marginBottom: 2, textAlign: "center" },
  input: { backgroundColor: c.input, color: c.text, padding: 10, borderRadius: 6, marginBottom: 10 },
  switchBtn: { padding: 10, backgroundColor: c.control, borderRadius: 6, marginBottom: 10 },
  switchText: { color: c.text, textAlign: "center" },
});
