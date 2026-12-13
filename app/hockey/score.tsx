import { useState, useEffect, useCallback } from "react";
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

/** Portrait: period name above the clock + its buttons under it (44 dp touch targets). */
const CLOCK_EXTRA_H = 72;
/** Landscape: period name and buttons in a column beside the clock. */
const CLOCK_SIDE = { width: 150, height: 130 };
import { useGameTimer, type TimerSnapshot } from "@/hooks/useGameTimer";
import { useCardManager, type Card } from "@/hooks/useCardManager";
import HockeyPenaltyButtons from "@/components/HockeyPenaltyButtons";
import HockeyPenaltyList from "@/components/HockeyPenaltyList";
import ResumeModal from "@/components/ResumeModal";
import SettingsModal from "@/components/SettingsModal";
import ScoreScreen from "@/components/ScoreScreen";
import ScoreHeader from "@/components/ScoreHeader";
import GameClock from "@/components/GameClock";
import TeamPanel from "@/components/TeamPanel";
import { applyScoreDelta } from "@/utils/scoring/common";
import { t } from "@/i18n";
import {
  canGoNextPeriod as canAdvancePeriod,
  getStrength,
  nextPeriod as getNextPeriod,
  playersOnIce as countPlayersOnIce,
  type Period,
} from "@/utils/scoring/hockey";
import { useTheme, useThemedStyles, type Theme } from "@/theme";
import StoppageTime from "@/components/StoppageTime";
import { useStoppageTime } from "@/hooks/useStoppageTime";
import { useEndWarning } from "@/hooks/useEndWarning";
import ScoreZoom from "@/components/ScoreZoom";
import { useScoreZoom } from "@/hooks/useScoreZoom";
import SportTutorial from "@/components/SportTutorial";
import InfoTip from "@/components/InfoTip";
import { useSportTutorial } from "@/hooks/useSportTutorial";

/** Hold a score this long to show it full screen (a tap still scores). */
const ZOOM_LONG_PRESS_MS = 500;

type HockeySave = {
  scoreA: number;
  scoreB: number;
  teamA: string;
  teamB: string;
  currentPeriod?: Period;
  periodDuration?: number;
  timer?: TimerSnapshot;
  penalties?: Card[];
};

export default function HockeyScore() {
  const styles = useThemedStyles(makeStyles);
  const c = useTheme();
  // Keep the screen on for the whole match; released when leaving the screen.
  useKeepAwake();
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [teamA, setTeamA] = useState(() => t("common.teamA"));
  const [teamB, setTeamB] = useState(() => t("common.teamB"));
  const [showModal, setShowModal] = useState(false);
  const [periodDuration, setPeriodDuration] = useState(20);
  const [currentPeriod, setCurrentPeriod] = useState<Period>(1);
  const buzzer = useAudioPlayer(require("../../assets/buzzer.mp3"));

  // The hockey clock is always shown: the period runs on it.
  const { isLandscape, scoreFont, clockFont } = useScoreLayout({
    hasClock: true, clockExtraH: CLOCK_EXTRA_H, clockSide: CLOCK_SIDE,
  });
  // Phone turned 180° towards the players: swap the teams to keep them on the same physical side.
  const isFlipped = useFlippedLayout(isLandscape);
  // Long press on a score: both scores full screen for a few seconds.
  const zoom = useScoreZoom();
  // First time this sport is opened: its tutorial (again from the ☰ menu).
  const tutorial = useSportTutorial("hockey");
  const {
    save,
    resume: resumeSave,
    clear: clearSave,
    hasSavedScore,
    isLoaded,
  } = usePersistedScore<HockeySave>("hockey");

  const playBuzz = useCallback(async () => {
    try {
      await buzzer.seekTo(0);
      buzzer.play();
    } catch (e) {
      if (__DEV__) console.warn("Buzzer error:", e);
    }
  }, [buzzer]);

  const {
    timeLeft,
    isRunning,
    start,
    stop,
    resume,
    reset: resetTimer,
    getSnapshot: getTimerSnapshot,
    restore: restoreTimer,
  } = useGameTimer(playBuzz);

  // Added time: counted apart from the match clock, which it never changes.
  // One short vibration 10 s before the end of the period (clock running only).
  useEndWarning(timeLeft, isRunning);
  const stoppage = useStoppageTime("hockey");

  const { cards, addCard, resetCards, restoreCards } = useCardManager(isRunning);

  useEffect(() => {
    if (!isLoaded) return;
    // timeLeft and the penalty timers change every second while the clock
    // runs: the save is at most ~1 s behind, and flushed when backgrounded.
    save({
      scoreA, scoreB, teamA, teamB, currentPeriod, periodDuration,
      timer: getTimerSnapshot(), penalties: cards,
    });
  }, [scoreA, scoreB, teamA, teamB, currentPeriod, periodDuration, timeLeft, isRunning, cards, isLoaded, save, getTimerSnapshot]);

  const handleResume = useCallback(() => {
    const data = resumeSave();
    if (!data) return;
    setScoreA(data.scoreA);
    setScoreB(data.scoreB);
    setTeamA(data.teamA);
    setTeamB(data.teamB);
    if (data.currentPeriod !== undefined) setCurrentPeriod(data.currentPeriod);
    if (data.periodDuration !== undefined) setPeriodDuration(data.periodDuration);
    // Clock restored paused (▶ Reprendre); the penalties go on with it.
    if (data.timer) restoreTimer(data.timer);
    if (data.penalties) restoreCards(data.penalties);
  }, [resumeSave, restoreTimer, restoreCards]);

  const resetScores = useCallback(() => {
    stoppage.reset();
    setScoreA(0);
    setScoreB(0);
    setCurrentPeriod(1);
    resetTimer();
    resetCards();
  }, [resetTimer, resetCards, stoppage.reset]);

  const handleAddPenalty = useCallback(
    (team: "A" | "B", type: string, seconds: number | undefined) => {
      addCard(team, type, seconds);
    },
    [addCard],
  );

  const handleScore = useCallback((team: "A" | "B", delta: number) => {
    if (team === "A") setScoreA((s) => applyScoreDelta(s, delta));
    else setScoreB((s) => applyScoreDelta(s, delta));
  }, []);

  const nextPeriod = useCallback(() => {
    resetTimer();
    const next = getNextPeriod(currentPeriod, scoreA, scoreB);
    if (next !== null) setCurrentPeriod(next);
  }, [currentPeriod, scoreA, scoreB, resetTimer]);

  const canGoNextPeriod = canAdvancePeriod(currentPeriod, scoreA, scoreB);

  const periodLabel = (p: Period) =>
    p === "OT" ? t("hockey.overtime") : t("hockey.period", { n: p });

  const playersOnIce = (team: "A" | "B") => countPlayersOnIce(cards, team);
  const strengthA = getStrength(cards, "A");
  const strengthB = getStrength(cards, "B");

  // Period + clock: in the header band in landscape, its own band in portrait.
  const clock = (
    <GameClock
      seconds={isRunning || timeLeft > 0 ? timeLeft : periodDuration * 60}
      fontSize={clockFont}
      extraBelow={!isLandscape}
      extra={
        <StoppageTime
          seconds={stoppage.seconds}
          running={stoppage.running}
          onToggle={stoppage.toggle}
          onReset={stoppage.reset}
          clockFont={clockFont}
        />
      }
      running={isRunning}
      paused={!isRunning && timeLeft > 0}
      // ⏸ pauses; ▶ resumes a paused / restored clock, or starts the period.
      onToggle={() => (isRunning ? stop() : timeLeft > 0 ? resume() : start(periodDuration))}
      horizontal={isLandscape}
      label={<View style={styles.infoRow}><Text style={styles.periodLabel}>{periodLabel(currentPeriod)}</Text><InfoTip text={t("info.period_hockey")} testID="info-period" /></View>}
      controls={
      <View style={[styles.timerControls, isLandscape && styles.timerControlsColumn]}>
        {canGoNextPeriod && (
          <TouchableOpacity
            style={[styles.timerBtn, styles.timerBtnNext]}
            onPress={nextPeriod}
          >
            <Text style={styles.timerBtnText}>
              {currentPeriod === 3
                ? t("hockey.nextOvertime")
                : t("hockey.nextPeriod", { n: (currentPeriod as number) + 1 })}
            </Text>
          </TouchableOpacity>
        )}
      </View>
      }
    />
  );

  // Android back button: confirm before leaving a match in progress.
  useConfirmLeave(scoreA > 0 || scoreB > 0 || isRunning || timeLeft > 0);

  return (
    <ScoreScreen style={styles.container}>
      <ScoreZoom visible={zoom.visible} onClose={zoom.close} scores={[scoreA, scoreB]} isLandscape={isLandscape} flipped={isFlipped} />
      <SportTutorial sport="hockey" visible={tutorial.visible} onClose={tutorial.close} />
      <ResumeModal
        visible={hasSavedScore}
        onResume={handleResume}
        onDiscard={() => { clearSave(); stoppage.reset(); }}
      />

      <SettingsModal
        onTutorial={tutorial.replay}
        visible={showModal}
        onClose={() => setShowModal(false)}
        onReset={resetScores}
      >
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
        <Text style={styles.inputTitle}>{t("settings.periodDuration")}</Text>
        <TextInput
          value={periodDuration.toString()}
          onChangeText={(t) => {
            const n = Number(t);
            if (!isNaN(n) && n > 0) setPeriodDuration(n);
          }}
          style={styles.input}
          keyboardType="numeric"
        />
      </SettingsModal>

      <ScoreHeader
        icon={<MaterialCommunityIcons name="hockey-sticks" size={26} color={c.scoreText} />}
        onMenu={() => setShowModal(true)}
        center={isLandscape ? clock : null}
      />

      {!isLandscape && clock}
      <View style={[styles.teamsRow, isLandscape && styles.teamsRowLandscape, isFlipped && flippedRow]}>
        <TeamPanel
          key="A"
          side="A"
          isLandscape={isLandscape}
          flipped={isFlipped}
          title={<Text style={styles.teamName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{teamA}</Text>}
          info={
            <>
              <Text style={styles.playersOnIce}>{t("hockey.players", { count: playersOnIce("A") })}</Text>
              {strengthA === "superiority" && <Text style={styles.superiority}>{t("hockey.powerPlay")}</Text>}
              {strengthA === "inferiority" && <Text style={styles.inferiority}>{t("hockey.shortHanded")}</Text>}
              <HockeyPenaltyList team="A" cards={cards} />
            </>
          }
          scoreAside={
            <TouchableOpacity onPress={() => handleScore("A", -1)}>
              <MaterialCommunityIcons name="eraser" size={32} color={c.scoreText} />
            </TouchableOpacity>
          }
          score={
            <TouchableOpacity onPress={() => handleScore("A", 1)} onLongPress={zoom.open} delayLongPress={ZOOM_LONG_PRESS_MS} accessibilityHint={t("zoom.hint")}>
              <Text style={[styles.score, { fontSize: scoreFont }]} numberOfLines={1} adjustsFontSizeToFit>{scoreA}</Text>
            </TouchableOpacity>
          }
          actions={<HockeyPenaltyButtons team="A" teamName={teamA} onAddPenalty={handleAddPenalty} />}
        />
        <TeamPanel
          key="B"
          side="B"
          isLandscape={isLandscape}
          flipped={isFlipped}
          title={<Text style={styles.teamName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{teamB}</Text>}
          info={
            <>
              <Text style={styles.playersOnIce}>{t("hockey.players", { count: playersOnIce("B") })}</Text>
              {strengthB === "superiority" && <Text style={styles.superiority}>{t("hockey.powerPlay")}</Text>}
              {strengthB === "inferiority" && <Text style={styles.inferiority}>{t("hockey.shortHanded")}</Text>}
              <HockeyPenaltyList team="B" cards={cards} />
            </>
          }
          scoreAside={
            <TouchableOpacity onPress={() => handleScore("B", -1)}>
              <MaterialCommunityIcons name="eraser" size={32} color={c.scoreText} />
            </TouchableOpacity>
          }
          score={
            <TouchableOpacity onPress={() => handleScore("B", 1)} onLongPress={zoom.open} delayLongPress={ZOOM_LONG_PRESS_MS} accessibilityHint={t("zoom.hint")}>
              <Text style={[styles.score, { fontSize: scoreFont }]} numberOfLines={1} adjustsFontSizeToFit>{scoreB}</Text>
            </TouchableOpacity>
          }
          actions={<HockeyPenaltyButtons team="B" teamName={teamB} onAddPenalty={handleAddPenalty} />}
        />
      </View>
    </ScoreScreen>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    infoRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  container: { paddingHorizontal: 10, paddingBottom: 6 },
  // Portrait: teams stacked top / bottom. Landscape: side by side.
  teamsRow: {
    flex: 1,
    flexDirection: "column",
    justifyContent: "space-around",
    alignItems: "stretch",
    gap: 10,
  },
  teamsRowLandscape: { flexDirection: "row", alignItems: "stretch", gap: 16, paddingBottom: 8 },
  teamName: { fontSize: 22, fontWeight: "bold", color: c.scoreText },
  playersOnIce: { fontSize: 13, color: c.scoreMuted },
  score: { color: c.scoreText, fontWeight: "bold" },
  periodLabel: {
    color: c.scoreMuted,
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  timerControls: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  timerControlsColumn: { flexDirection: "column", alignItems: "stretch", maxWidth: CLOCK_SIDE.width },
  timerBtn: {
    backgroundColor: "#1a7a3a",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    minHeight: 44,
    justifyContent: "center",
  },
  timerBtnNext: { backgroundColor: "#1a3a7a" },
  timerBtnText: { color: c.onAccent, fontSize: 13, fontWeight: "bold" },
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
  superiority: { fontSize: 12, color: "#2ecc71", fontWeight: "bold" },
  inferiority: { fontSize: 12, color: "#e74c3c", fontWeight: "bold" },
});
