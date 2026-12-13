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
import { useGameTimer, type TimerSnapshot } from "@/hooks/useGameTimer";
import ResumeModal from "@/components/ResumeModal";
import SettingsModal from "@/components/SettingsModal";
import ScoreScreen from "@/components/ScoreScreen";
import ScoreHeader from "@/components/ScoreHeader";
import GameClock from "@/components/GameClock";
import TeamPanel from "@/components/TeamPanel";
import { applyScoreDelta } from "@/utils/scoring/common";
import { t } from "@/i18n";
import { useTheme, useThemedStyles, type Theme } from "@/theme";
import StoppageTime from "@/components/StoppageTime";
import { useStoppageTime } from "@/hooks/useStoppageTime";
import { useEndWarning } from "@/hooks/useEndWarning";
import ScoreZoom from "@/components/ScoreZoom";
import { useScoreZoom } from "@/hooks/useScoreZoom";
import SportTutorial from "@/components/SportTutorial";
import { useSportTutorial } from "@/hooks/useSportTutorial";

/** Hold a score this long to show it full screen (a tap still scores). */
const ZOOM_LONG_PRESS_MS = 500;

type BasketballSave = {
  scoreA: number; scoreB: number; teamA: string; teamB: string;
  // Optional: older saves only have the scores.
  timer?: TimerSnapshot;
  timeout?: TimerSnapshot; timeoutsA?: number; timeoutsB?: number;
};

const TIMEOUT_MINUTES = 0.5;

export default function BasketScore() {
  const styles = useThemedStyles(makeStyles);
  const c = useTheme();
  // Keep the screen on for the whole match; released when leaving the screen.
  useKeepAwake();
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [teamA, setTeamA] = useState(() => t("common.teamA"));
  const [teamB, setTeamB] = useState(() => t("common.teamB"));
  const [showModal, setShowModal] = useState(false);
  const [quarterDuration, setQuarterDuration] = useState(10);
  const [timeoutsPerTeam, setTimeoutsPerTeam] = useState(2);
  const [timeoutsA, setTimeoutsA] = useState(2);
  const [timeoutsB, setTimeoutsB] = useState(2);
  const [isTraining, setIsTraining] = useState(true);
  const buzzer = useAudioPlayer(require("../../assets/buzzer.mp3"));

  const { save, resume: resumeSave, clear: clearSave, hasSavedScore, isLoaded } = usePersistedScore<BasketballSave>("basketball");

  const playBuzz = useCallback(async () => {
    try {
      await buzzer.seekTo(0);
      buzzer.play();
    } catch (e) {
      if (__DEV__) console.warn("Buzzer error:", e);
    }
  }, [buzzer]);

  const {
    timeLeft, isRunning: isQuarterRunning, start: startQuarterTimer, resume: resumeTimer, stop: pauseTimer,
    reset: resetTimer, getSnapshot: getTimerSnapshot, restore: restoreTimer,
  } = useGameTimer(playBuzz);

  // Added time: counted apart from the match clock, which it never changes.
  // One short vibration 10 s before the end of the period (clock running only).
  useEndWarning(timeLeft, isQuarterRunning);
  const stoppage = useStoppageTime("basketball");

  // 30 s timeout: same wall-clock countdown as the match clock; buzzer at the end.
  const {
    timeLeft: timeoutLeft, isRunning: isTimeout, start: startTimeoutClock,
    resume: resumeTimeoutClock, reset: resetTimeoutClock,
    getSnapshot: getTimeoutSnapshot, restore: restoreTimeoutClock,
  } = useGameTimer(playBuzz);

  // The clock is shown (and gets the biggest digits) unless the match clock is off.
  const hasClock = isTraining || isQuarterRunning || timeLeft > 0;
  const { isLandscape, scoreFont, clockFont } = useScoreLayout({ hasClock });
  // Phone turned 180° towards the players: swap the teams to keep them on the same physical side.
  const isFlipped = useFlippedLayout(isLandscape);
  // Long press on a score: both scores full screen for a few seconds.
  const zoom = useScoreZoom();
  // First time this sport is opened: its tutorial (again from the ☰ menu).
  const tutorial = useSportTutorial("basketball");

  useEffect(() => {
    if (!isLoaded) return;
    // timeLeft changes every second while the clock runs: the saved clock is
    // at most ~1 s behind, and the save is flushed when the app is backgrounded.
    save({
      scoreA, scoreB, teamA, teamB, timer: getTimerSnapshot(),
      timeout: getTimeoutSnapshot(), timeoutsA, timeoutsB,
    });
  }, [
    scoreA, scoreB, teamA, teamB, timeLeft, isQuarterRunning, timeoutLeft, isTimeout,
    timeoutsA, timeoutsB, isLoaded, save, getTimerSnapshot, getTimeoutSnapshot,
  ]);

  const handleResume = useCallback(() => {
    const data = resumeSave();
    if (!data) return;
    setScoreA(data.scoreA); setScoreB(data.scoreB);
    setTeamA(data.teamA); setTeamB(data.teamB);
    // Clock restored paused: ▶ goes on from there.
    if (data.timer) restoreTimer(data.timer);
    if (data.timeoutsA !== undefined) setTimeoutsA(data.timeoutsA);
    if (data.timeoutsB !== undefined) setTimeoutsB(data.timeoutsB);
    // A timeout in progress goes on with the time it had left.
    if (data.timeout) {
      restoreTimeoutClock(data.timeout);
      resumeTimeoutClock();
    }
  }, [resumeSave, restoreTimer, restoreTimeoutClock, resumeTimeoutClock]);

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
    stoppage.reset();
    resetTimeoutClock();
    setScoreA(0);
    setScoreB(0);
    setTimeoutsA(timeoutsPerTeam);
    setTimeoutsB(timeoutsPerTeam);
    resetTimer();
  }, [timeoutsPerTeam, resetTimer, resetTimeoutClock, stoppage.reset]);

  const handleScore = useCallback((team: "A" | "B", delta: number) => {
    if (team === "A") setScoreA((s) => applyScoreDelta(s, delta));
    else setScoreB((s) => applyScoreDelta(s, delta));
  }, []);

  // Android back button: confirm before leaving a match in progress.
  useConfirmLeave(scoreA > 0 || scoreB > 0 || isQuarterRunning || timeLeft > 0);

  const clock = hasClock ? (
    <GameClock
      seconds={isQuarterRunning || timeLeft > 0 ? timeLeft : quarterDuration * 60}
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
      running={isQuarterRunning}
      paused={!isQuarterRunning && timeLeft > 0}
      // ⏸ pauses; ▶ resumes a paused / restored clock, or starts a new period.
      onToggle={isTraining || timeLeft > 0 ? () => (isQuarterRunning ? pauseTimer() : timeLeft > 0 ? resumeTimer() : startQuarterTimer(quarterDuration)) : undefined}
    />
  ) : null;

  return (
    <ScoreScreen>
      <ScoreZoom visible={zoom.visible} onClose={zoom.close} scores={[scoreA, scoreB]} isLandscape={isLandscape} flipped={isFlipped} />
      <SportTutorial sport="basketball" visible={tutorial.visible} onClose={tutorial.close} />
      <ResumeModal visible={hasSavedScore} onResume={handleResume} onDiscard={() => { clearSave(); stoppage.reset(); }} />

      <SettingsModal onTutorial={tutorial.replay} visible={showModal} onClose={() => setShowModal(false)} onReset={resetScores}>
        <TextInput placeholder={t("common.teamAName")} value={teamA} onChangeText={setTeamA} style={styles.input} />
        <TextInput placeholder={t("common.teamBName")} value={teamB} onChangeText={setTeamB} style={styles.input} />
        <Text style={styles.inputTitle}>{t("settings.quarterDuration")}</Text>
        <TextInput
          placeholder={t("settings.quarterDuration")}
          value={quarterDuration.toString()}
          onChangeText={(t) => { const v = parseInt(t, 10); if (!isNaN(v) && v > 0) setQuarterDuration(v); }}
          style={styles.input}
          keyboardType="numeric"
        />
        <Text style={styles.inputTitle}>{t("settings.timeoutsPerTeam")}</Text>
        <TextInput
          placeholder={t("settings.timeoutsPerTeam")}
          value={timeoutsPerTeam.toString()}
          onChangeText={(t) => {
            const val = parseInt(t, 10);
            if (!isNaN(val) && val >= 0) {
              setTimeoutsPerTeam(val);
              setTimeoutsA(val);
              setTimeoutsB(val);
            }
          }}
          style={styles.input}
          keyboardType="numeric"
        />
        <TouchableOpacity style={styles.switchBtn} onPress={() => setIsTraining((v) => !v)}>
          <Text style={styles.switchText}>{t("settings.matchMode", { value: isTraining ? "✅" : "❌" })}</Text>
        </TouchableOpacity>
      </SettingsModal>

      {/* Clock: in the header band in landscape, its own band in portrait. */}
      <ScoreHeader
        icon={<MaterialCommunityIcons name="basketball-hoop-outline" size={26} color={c.scoreText} />}
        onMenu={() => setShowModal(true)}
        center={isLandscape ? clock : null}
      />
      {!isLandscape && clock}

      {/* Timeout banner */}
      {isTimeout && (
        <View style={styles.timeoutBanner}>
          <Text style={styles.timeoutText}>{t("clock.timeoutBanner", { seconds: timeoutLeft })}</Text>
        </View>
      )}

      {/* Teams */}
      <View style={[styles.teamsRow, isLandscape && styles.teamsRowLandscape, isFlipped && flippedRow]}>
        {([["A", teamA, scoreA, timeoutsA], ["B", teamB, scoreB, timeoutsB]] as const).map(([team, name, score, timeouts]) => (
          <TeamPanel
            key={team}
            side={team}
            isLandscape={isLandscape}
            flipped={isFlipped}
            title={<Text style={styles.teamName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{name}</Text>}
            scoreAside={
              <TouchableOpacity onPress={() => handleScore(team, -1)}>
                <MaterialCommunityIcons name="eraser" size={28} color={c.scoreText} />
              </TouchableOpacity>
            }
            score={
              <TouchableOpacity onPress={() => handleScore(team, 2)} onLongPress={zoom.open} delayLongPress={ZOOM_LONG_PRESS_MS} accessibilityHint={t("zoom.hint")}>
                <Text style={[styles.score, { fontSize: scoreFont }]} numberOfLines={1} adjustsFontSizeToFit>{score}</Text>
              </TouchableOpacity>
            }
            actions={
              // 4 buttons in a row in portrait, a 2×2 grid in landscape
              <View style={[styles.row, isLandscape && styles.grid]}>
                <TouchableOpacity onPress={() => handleScore(team, 1)}><Text style={styles.btn}>+1</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => handleScore(team, 2)}><Text style={styles.btn}>+2</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => handleScore(team, 3)}><Text style={styles.btn}>+3</Text></TouchableOpacity>
                <TouchableOpacity disabled={isTimeout} style={isTimeout && styles.disabled} onPress={() => startTimeout(team)}><Text style={styles.btn}>{t("clock.timeoutButton", { count: timeouts })}</Text></TouchableOpacity>
              </View>
            }
          />
        ))}
      </View>
    </ScoreScreen>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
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
  teamName: { fontSize: 24, fontWeight: "bold", color: c.scoreText, marginBottom: 10 },
  score: { color: c.scoreText, fontWeight: "bold" },
  row: { flexDirection: "row", gap: 10 },
  grid: { flexWrap: "wrap", justifyContent: "center", maxWidth: 160 },
  btn: { fontSize: 18, color: c.text, backgroundColor: c.control, paddingVertical: 13, paddingHorizontal: 10, borderRadius: 8 },
  disabled: { opacity: 0.4 },
  inputTitle: { fontSize: 12, color: c.text, marginBottom: 2, textAlign: "center" },
  input: { backgroundColor: c.input, color: c.text, padding: 10, borderRadius: 6, marginBottom: 10 },
  switchBtn: { padding: 10, backgroundColor: c.control, borderRadius: 6, marginBottom: 10 },
  switchText: { color: c.text, textAlign: "center" },
});
