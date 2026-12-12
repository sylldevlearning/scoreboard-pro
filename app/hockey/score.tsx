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
import { useCardManager, type Card } from "@/hooks/useCardManager";
import HockeyPenaltyButtons from "@/components/HockeyPenaltyButtons";
import HockeyPenaltyList from "@/components/HockeyPenaltyList";
import ResumeModal from "@/components/ResumeModal";
import SettingsModal from "@/components/SettingsModal";
import ImmersiveMode from "@/components/ImmersiveMode";
import RotateButton from "@/components/RotateButton";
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

  const { width, isPortrait, isLandscape, scoreFont } = useScoreLayout();
  // Phone turned 180° towards the players: swap the teams to keep them on the same physical side.
  const isFlipped = useFlippedLayout(isLandscape);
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
    setScoreA(0);
    setScoreB(0);
    setCurrentPeriod(1);
    resetTimer();
    resetCards();
  }, [resetTimer, resetCards]);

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

  const formatTime = (seconds: number) =>
    `${Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  const periodLabel = (p: Period) =>
    p === "OT" ? t("hockey.overtime") : t("hockey.period", { n: p });

  const playersOnIce = (team: "A" | "B") => countPlayersOnIce(cards, team);
  const strengthA = getStrength(cards, "A");
  const strengthB = getStrength(cards, "B");

  // Period + clock: above the teams in portrait, centre column in landscape.
  const clock = (
    <View style={[styles.timerArea, isLandscape && styles.timerAreaLandscape]}>
      <Text style={styles.periodLabel}>{periodLabel(currentPeriod)}</Text>
      <Text style={styles.timerDisplay}>
        {isRunning || timeLeft > 0
          ? formatTime(timeLeft)
          : formatTime(periodDuration * 60)}
      </Text>
      <View style={styles.timerControls}>
        {!isRunning ? (
          <TouchableOpacity
            style={styles.timerBtn}
            onPress={() => (timeLeft > 0 ? resume() : start(periodDuration))}
          >
            <Text style={styles.timerBtnText}>
              {timeLeft > 0 ? t("hockey.resume") : t("hockey.start")}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.timerBtn, styles.timerBtnPause]}
            onPress={stop}
          >
            <Text style={styles.timerBtnText}>{t("hockey.pause")}</Text>
          </TouchableOpacity>
        )}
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
    </View>
  );

  // Android back button: confirm before leaving a match in progress.
  useConfirmLeave(scoreA > 0 || scoreB > 0 || isRunning || timeLeft > 0);

  return (
    <View style={[styles.container, { paddingTop: isPortrait ? 60 : HEADER_H }]}>
      {/* Full screen: status and navigation bars hidden while on this screen. */}
      <ImmersiveMode />
      <ResumeModal
        visible={hasSavedScore}
        onResume={handleResume}
        onDiscard={clearSave}
      />

      <SettingsModal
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

      {/* Burger — right corner, clear of centered timerArea */}
      <View style={[styles.burger, isLandscape && styles.burgerLandscape]}>
        <RotateButton />
        <TouchableOpacity style={styles.burgerBtn} onPress={() => setShowModal(true)}>
          <MaterialCommunityIcons name="hockey-sticks" size={26} color="white" />
          <Text style={styles.burgerText}>☰</Text>
        </TouchableOpacity>
      </View>

      {!isLandscape && clock}
      <View style={[styles.teamsRow, isLandscape && styles.teamsRowLandscape, isFlipped && flippedRow]}>
        <TeamPanel
          key="A"
          side="A"
          isLandscape={isLandscape}
          flipped={isFlipped}
          title={<Text style={styles.teamName} numberOfLines={1}>{teamA}</Text>}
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
              <MaterialCommunityIcons name="eraser" size={32} color="white" />
            </TouchableOpacity>
          }
          score={
            <TouchableOpacity onPress={() => handleScore("A", 1)}>
              <Text style={[styles.score, { fontSize: scoreFont }]}>{scoreA}</Text>
            </TouchableOpacity>
          }
          actions={<HockeyPenaltyButtons team="A" teamName={teamA} onAddPenalty={handleAddPenalty} />}
        />
        {isLandscape && clock}
        <TeamPanel
          key="B"
          side="B"
          isLandscape={isLandscape}
          flipped={isFlipped}
          title={<Text style={styles.teamName} numberOfLines={1}>{teamB}</Text>}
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
              <MaterialCommunityIcons name="eraser" size={32} color="white" />
            </TouchableOpacity>
          }
          score={
            <TouchableOpacity onPress={() => handleScore("B", 1)}>
              <Text style={[styles.score, { fontSize: scoreFont }]}>{scoreB}</Text>
            </TouchableOpacity>
          }
          actions={<HockeyPenaltyButtons team="B" teamName={teamB} onAddPenalty={handleAddPenalty} />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    padding: 10,
  },
  teamsRow: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  teamsRowLandscape: { alignItems: "stretch", gap: 16, paddingBottom: 8 },
  teamName: { fontSize: 22, fontWeight: "bold", color: "#fff" },
  playersOnIce: { fontSize: 13, color: "#aaa" },
  score: { color: "#fff", fontWeight: "bold" },
  burger: { position: "absolute", top: 30, right: "3%", zIndex: 10, flexDirection: "row", alignItems: "center", gap: 4 },
  burgerLandscape: { top: 4 },
  burgerBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  burgerText: { fontSize: 26, color: "white" },
  timerArea: { alignItems: "center", marginBottom: 8 },
  timerAreaLandscape: { justifyContent: "center", marginBottom: 0, maxWidth: 220 },
  periodLabel: {
    color: "#aaa",
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  timerDisplay: {
    color: "#fff",
    fontSize: 36,
    fontWeight: "bold",
    marginVertical: 4,
  },
  timerControls: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  timerBtn: {
    backgroundColor: "#1a7a3a",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    minHeight: 44,
    justifyContent: "center",
  },
  timerBtnPause: { backgroundColor: "#7a5a1a" },
  timerBtnNext: { backgroundColor: "#1a3a7a" },
  timerBtnText: { color: "#fff", fontSize: 13, fontWeight: "bold" },
  inputTitle: {
    fontSize: 12,
    color: "#fff",
    marginBottom: 2,
    textAlign: "center",
  },
  input: {
    backgroundColor: "#333",
    color: "#fff",
    padding: 10,
    borderRadius: 6,
    marginBottom: 10,
  },
  superiority: { fontSize: 12, color: "#2ecc71", fontWeight: "bold" },
  inferiority: { fontSize: 12, color: "#e74c3c", fontWeight: "bold" },
});
