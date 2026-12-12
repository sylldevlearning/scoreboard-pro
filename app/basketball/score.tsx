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
import { HEADER_H, useScoreLayout } from "@/hooks/useScoreLayout";
import { useGameTimer, type TimerSnapshot } from "@/hooks/useGameTimer";
import ResumeModal from "@/components/ResumeModal";
import SettingsModal from "@/components/SettingsModal";
import ImmersiveMode from "@/components/ImmersiveMode";
import RotateButton from "@/components/RotateButton";
import TeamPanel from "@/components/TeamPanel";
import { applyScoreDelta } from "@/utils/scoring/common";
import { t } from "@/i18n";

type BasketballSave = {
  scoreA: number; scoreB: number; teamA: string; teamB: string;
  // Optional: older saves only have the scores.
  timer?: TimerSnapshot;
  timeout?: TimerSnapshot; timeoutsA?: number; timeoutsB?: number;
};

const TIMEOUT_MINUTES = 0.5;

export default function BasketScore() {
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

  const { width, isPortrait, isLandscape, scoreFont } = useScoreLayout();
  // Phone turned 180° towards the players: swap the teams to keep them on the same physical side.
  const isFlipped = useFlippedLayout(isLandscape);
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
    timeLeft, isRunning: isQuarterRunning, start: startQuarterTimer, resume: resumeTimer,
    reset: resetTimer, getSnapshot: getTimerSnapshot, restore: restoreTimer,
  } = useGameTimer(playBuzz);

  // 30 s timeout: same wall-clock countdown as the match clock; buzzer at the end.
  const {
    timeLeft: timeoutLeft, isRunning: isTimeout, start: startTimeoutClock,
    resume: resumeTimeoutClock, reset: resetTimeoutClock,
    getSnapshot: getTimeoutSnapshot, restore: restoreTimeoutClock,
  } = useGameTimer(playBuzz);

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
    resetTimeoutClock();
    setScoreA(0);
    setScoreB(0);
    setTimeoutsA(timeoutsPerTeam);
    setTimeoutsB(timeoutsPerTeam);
    resetTimer();
  }, [timeoutsPerTeam, resetTimer, resetTimeoutClock]);

  const handleScore = useCallback((team: "A" | "B", delta: number) => {
    if (team === "A") setScoreA((s) => applyScoreDelta(s, delta));
    else setScoreB((s) => applyScoreDelta(s, delta));
  }, []);

  // Android back button: confirm before leaving a match in progress.
  useConfirmLeave(scoreA > 0 || scoreB > 0 || isQuarterRunning || timeLeft > 0);

  return (
    <View style={styles.container}>
      {/* Full screen: status and navigation bars hidden while on this screen. */}
      <ImmersiveMode />
      <ResumeModal visible={hasSavedScore} onResume={handleResume} onDiscard={clearSave} />

      <SettingsModal visible={showModal} onClose={() => setShowModal(false)} onReset={resetScores}>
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

      {/* Header */}
      <View style={[styles.header, { paddingTop: isPortrait ? 30 : 6 }]}>
        <View style={styles.timerArea}>
          {(isQuarterRunning || timeLeft > 0) && (
            <Text style={styles.timerDisplay}>
              ⏱️ {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}
            </Text>
          )}
          {isTraining && !isQuarterRunning && (
            // A restored clock (timeLeft > 0) goes on; otherwise a new period starts.
            <TouchableOpacity onPress={() => (timeLeft > 0 ? resumeTimer() : startQuarterTimer(quarterDuration))}>
              <Text style={styles.timerStart}>▶️</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={{ flex: 1 }} />
        <RotateButton />
        <TouchableOpacity style={styles.burger} onPress={() => setShowModal(true)}>
          <MaterialCommunityIcons name="basketball-hoop-outline" size={26} color="white" />
          <Text style={styles.burgerText}>☰</Text>
        </TouchableOpacity>
      </View>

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
            title={<Text style={styles.teamName} numberOfLines={1}>{name}</Text>}
            scoreAside={
              <TouchableOpacity onPress={() => handleScore(team, -1)}>
                <MaterialCommunityIcons name="eraser" size={28} color="white" />
              </TouchableOpacity>
            }
            score={
              <TouchableOpacity onPress={() => handleScore(team, 2)}>
                <Text style={[styles.score, { fontSize: scoreFont }]}>{score}</Text>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", flexDirection: "column" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingBottom: 4,
    minHeight: HEADER_H,
  },
  timerArea: { flexDirection: "row", alignItems: "center" },
  timerStart: { color: "#0f0", fontSize: 20, fontWeight: "bold" },
  timerDisplay: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  burger: { flexDirection: "row", alignItems: "center", gap: 6, padding: 8, minWidth: 44, minHeight: 44, justifyContent: "center" },
  burgerText: { fontSize: 26, color: "white" },
  timeoutBanner: {
    backgroundColor: "rgba(255,200,0,0.15)",
    paddingVertical: 4,
    alignItems: "center",
  },
  timeoutText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  teamsRow: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  teamsRowLandscape: { alignItems: "stretch", gap: 24, paddingHorizontal: 16, paddingBottom: 8 },
  teamName: { fontSize: 24, fontWeight: "bold", color: "#fff", marginBottom: 10 },
  score: { color: "#fff", fontWeight: "bold" },
  row: { flexDirection: "row", gap: 10 },
  grid: { flexWrap: "wrap", justifyContent: "center", width: 150 },
  btn: { fontSize: 18, color: "#fff", backgroundColor: "#444", paddingVertical: 13, paddingHorizontal: 10, borderRadius: 8 },
  disabled: { opacity: 0.4 },
  inputTitle: { fontSize: 12, color: "#fff", marginBottom: 2, textAlign: "center" },
  input: { backgroundColor: "#333", color: "#fff", padding: 10, borderRadius: 6, marginBottom: 10 },
  switchBtn: { padding: 10, backgroundColor: "#555", borderRadius: 6, marginBottom: 10 },
  switchText: { color: "#fff", textAlign: "center" },
});
