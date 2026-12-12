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
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePersistedScore } from "@/hooks/usePersistedScore";
import { useConfirmLeave } from "@/hooks/useConfirmLeave";
import { useFlippedLayout, flippedRow } from "@/hooks/useFlippedLayout";
import { HEADER_H, useScoreLayout } from "@/hooks/useScoreLayout";
import { useGameTimer, type TimerSnapshot } from "@/hooks/useGameTimer";
import { useCardManager } from "@/hooks/useCardManager";
import type { Card, CardTypeConfig } from "@/hooks/useCardManager";
import CardTracker from "@/components/CardTracker";
import CardActionButtons from "@/components/CardActionButtons";
import ResumeModal from "@/components/ResumeModal";
import SettingsModal from "@/components/SettingsModal";
import ImmersiveMode from "@/components/ImmersiveMode";
import RotateButton from "@/components/RotateButton";
import TeamPanel from "@/components/TeamPanel";
import { applyScoreDelta } from "@/utils/scoring/common";
import { shouldAddAutoRed } from "@/utils/scoring/football";
import { t } from "@/i18n";

const footballCards = (): CardTypeConfig[] => [
  { type: "yellow", label: t("cards.yellow"), emoji: "🟨", color: "#f1c40f" },
  { type: "red", label: t("cards.red"), emoji: "🟥", color: "#e74c3c" },
];

type FootballSave = {
  scoreA: number; scoreB: number; teamA: string; teamB: string;
  // Optional: older saves only have the scores.
  timer?: TimerSnapshot; cards?: Card[];
};

export default function FootballScore() {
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
  const buzzer = useAudioPlayer(require("../../assets/buzzer.mp3"));

  const { width, isPortrait, isLandscape, scoreFont } = useScoreLayout();
  // Phone turned 180° towards the players: swap the teams to keep them on the same physical side.
  const isFlipped = useFlippedLayout(isLandscape);
  const { save, resume: resumeSave, clear: clearSave, hasSavedScore, isLoaded } = usePersistedScore<FootballSave>("football");

  const playBuzz = useCallback(async () => {
    try {
      await buzzer.seekTo(0);
      buzzer.play();
    } catch (e) {
      if (__DEV__) console.warn("Buzzer error:", e);
    }
  }, [buzzer]);

  const {
    timeLeft, isRunning: isHalfRunning, start: startHalfTimer, resume: resumeTimer,
    reset: resetTimer, getSnapshot: getTimerSnapshot, restore: restoreTimer,
  } = useGameTimer(playBuzz);

  const { cards, addCard, getCardCount, resetCards, restoreCards } = useCardManager();

  useEffect(() => {
    if (!isLoaded) return;
    // timeLeft changes every second while the clock runs: the saved clock is
    // at most ~1 s behind, and the save is flushed when the app is backgrounded.
    save({ scoreA, scoreB, teamA, teamB, timer: getTimerSnapshot(), cards });
  }, [scoreA, scoreB, teamA, teamB, timeLeft, isHalfRunning, cards, isLoaded, save, getTimerSnapshot]);

  const handleResume = useCallback(() => {
    const data = resumeSave();
    if (!data) return;
    setScoreA(data.scoreA); setScoreB(data.scoreB);
    setTeamA(data.teamA); setTeamB(data.teamB);
    // Clock restored paused: ▶ goes on from there.
    if (data.timer) restoreTimer(data.timer);
    if (data.cards) restoreCards(data.cards);
  }, [resumeSave, restoreTimer, restoreCards]);

  const resetScores = useCallback(() => {
    setScoreA(0);
    setScoreB(0);
    resetTimer();
    resetCards();
  }, [resetTimer, resetCards]);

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
  useConfirmLeave(scoreA > 0 || scoreB > 0 || isHalfRunning || timeLeft > 0);

  return (
    <View style={styles.container}>
      {/* Full screen: status and navigation bars hidden while on this screen. */}
      <ImmersiveMode />
      <ResumeModal visible={hasSavedScore} onResume={handleResume} onDiscard={clearSave} />

      <SettingsModal visible={showModal} onClose={() => setShowModal(false)} onReset={resetScores}>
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

      {/* Header */}
      <View style={[styles.header, { paddingTop: isPortrait ? 30 : 6 }]}>
        <View style={styles.timerArea}>
          {isTraining && !isHalfRunning && (
            // A restored clock (timeLeft > 0) goes on; otherwise a new period starts.
            <TouchableOpacity onPress={() => (timeLeft > 0 ? resumeTimer() : startHalfTimer(halfDuration))}>
              <Text style={styles.timerStart}>▶️</Text>
            </TouchableOpacity>
          )}
          {(isHalfRunning || timeLeft > 0) && (
            <Text style={styles.timerDisplay}>
              ⏱️ {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}
            </Text>
          )}
        </View>
        <View style={{ flex: 1 }} />
        <RotateButton />
        <TouchableOpacity style={styles.burger} onPress={() => setShowModal(true)}>
          <Ionicons name="football" size={26} color="white" />
          <Text style={styles.burgerText}>☰</Text>
        </TouchableOpacity>
      </View>

      {/* Teams */}
      <View style={[styles.teamsRow, isLandscape && styles.teamsRowLandscape, isFlipped && flippedRow]}>
        {([["A", teamA, scoreA], ["B", teamB, scoreB]] as const).map(([team, name, score]) => (
          <TeamPanel
            key={team}
            side={team}
            isLandscape={isLandscape}
            flipped={isFlipped}
            title={<Text style={styles.teamName} numberOfLines={1}>{name}</Text>}
            info={<CardTracker team={team} cards={cards} cardTypes={FOOTBALL_CARDS} />}
            scoreAside={
              <TouchableOpacity onPress={() => handleScore(team, -1)}>
                <MaterialCommunityIcons name="eraser" size={32} color="white" />
              </TouchableOpacity>
            }
            score={
              <TouchableOpacity onPress={() => handleScore(team, 1)}>
                <Text style={[styles.score, { fontSize: scoreFont }]}>{score}</Text>
              </TouchableOpacity>
            }
            actions={<CardActionButtons team={team} teamName={name} cardTypes={FOOTBALL_CARDS} onAddCard={handleAddCard} />}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    flexDirection: "column",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingBottom: 4,
    minHeight: HEADER_H,
  },
  timerArea: { flexDirection: "row", alignItems: "center" },
  timerStart: { color: "#0f0", fontSize: 22, fontWeight: "bold" },
  timerDisplay: { color: "#fff", fontSize: 22, fontWeight: "bold" },
  burger: { flexDirection: "row", alignItems: "center", gap: 6, padding: 8, minWidth: 44, minHeight: 44, justifyContent: "center" },
  burgerText: { fontSize: 26, color: "white" },
  teamsRow: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  teamsRowLandscape: { alignItems: "stretch", gap: 24, paddingHorizontal: 16, paddingBottom: 8 },
  teamName: { fontSize: 24, fontWeight: "bold", color: "#fff" },
  score: { color: "#fff", fontWeight: "bold" },
  inputTitle: { fontSize: 12, color: "#fff", marginBottom: 2, textAlign: "center" },
  input: { backgroundColor: "#333", color: "#fff", padding: 10, borderRadius: 6, marginBottom: 10 },
  switchBtn: { padding: 10, backgroundColor: "#555", borderRadius: 6, marginBottom: 10 },
  switchText: { color: "#fff", textAlign: "center" },
});
