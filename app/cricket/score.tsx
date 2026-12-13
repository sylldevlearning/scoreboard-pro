import { useState, useEffect, useCallback } from "react";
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
import { addWicket, correctWicket, getChaseResult, getFinalResult, nextBattingTeam } from "@/utils/scoring/cricket";
import { applyScoreDelta } from "@/utils/scoring/common";
import { t } from "@/i18n";
import { useTheme, useThemedStyles, type Theme } from "@/theme";
import ScoreZoom from "@/components/ScoreZoom";
import { useScoreZoom } from "@/hooks/useScoreZoom";
import SportTutorial from "@/components/SportTutorial";
import InfoTip from "@/components/InfoTip";
import { useSportTutorial } from "@/hooks/useSportTutorial";

type CricketSave = {
  teamA: string; teamB: string;
  runsA: number; wicketsA: number; oversA: number;
  runsB: number; wicketsB: number; oversB: number;
  currentInning: 1 | 2; battingTeam: "A" | "B";
};

export default function CricketScore() {
  const styles = useThemedStyles(makeStyles);
  const c = useTheme();
  // Keep the screen on for the whole match; released when leaving the screen.
  useKeepAwake();
  const [teamA, setTeamA] = useState(() => t("common.teamA"));
  const [teamB, setTeamB] = useState(() => t("common.teamB"));
  const [startingBattingTeam, setStartingBattingTeam] = useState<"A" | "B">("A");
  const [currentInning, setCurrentInning] = useState<1 | 2>(1);
  const [battingTeam, setBattingTeam] = useState<"A" | "B">("A");

  const [runsA, setRunsA] = useState(0);
  const [wicketsA, setWicketsA] = useState(0);
  const [oversA, setOversA] = useState(0);

  const [runsB, setRunsB] = useState(0);
  const [wicketsB, setWicketsB] = useState(0);
  const [oversB, setOversB] = useState(0);

  const [showModal, setShowModal] = useState(false);
  // null: no result shown; "draw" or the winning team.
  const [winner, setWinner] = useState<"A" | "B" | "draw" | null>(null);
  const [isMatchOver, setIsMatchOver] = useState(false);

  const { save, resume: resumeSave, clear: clearSave, hasSavedScore, isLoaded } = usePersistedScore<CricketSave>("cricket");
  const { isLandscape, scoreFont } = useScoreLayout();
  // Phone turned 180° towards the players: swap the teams to keep them on the same physical side.
  const isFlipped = useFlippedLayout(isLandscape);
  // Long press on a score: both scores full screen for a few seconds.
  const zoom = useScoreZoom();
  // First time this sport is opened: its tutorial (again from the ☰ menu).
  const tutorial = useSportTutorial("cricket");

  useEffect(() => {
    if (!isLoaded) return;
    save({ teamA, teamB, runsA, wicketsA, oversA, runsB, wicketsB, oversB, currentInning, battingTeam });
  }, [teamA, teamB, runsA, wicketsA, oversA, runsB, wicketsB, oversB, currentInning, battingTeam, isLoaded, save]);

  const handleResume = useCallback(() => {
    const data = resumeSave();
    if (!data) return;
    setTeamA(data.teamA); setTeamB(data.teamB);
    setRunsA(data.runsA); setWicketsA(data.wicketsA); setOversA(data.oversA);
    setRunsB(data.runsB); setWicketsB(data.wicketsB); setOversB(data.oversB);
    setCurrentInning(data.currentInning); setBattingTeam(data.battingTeam);
  }, [resumeSave]);

  const finishMatch = useCallback((result: "A" | "B" | "draw") => {
    setIsMatchOver(true);
    setWinner(result);
  }, []);

  // Second innings ends by itself once the target is passed or the side is all out.
  useEffect(() => {
    if (currentInning !== 2 || isMatchOver) return;
    const chasingA = battingTeam === "A";
    const result = getChaseResult(
      chasingA ? runsA : runsB,
      chasingA ? wicketsA : wicketsB,
      chasingA ? runsB : runsA,
      battingTeam
    );
    if (result) finishMatch(result.winner);
  }, [currentInning, battingTeam, runsA, runsB, wicketsA, wicketsB, isMatchOver, finishMatch]);

  const handleRun = useCallback((team: "A" | "B", run: number) => {
    if (isMatchOver) return;
    if (team === "A") setRunsA((r) => applyScoreDelta(r, run));
    else setRunsB((r) => applyScoreDelta(r, run));
  }, [isMatchOver]);

  const handleWicket = useCallback((team: "A" | "B") => {
    if (isMatchOver) return;
    if (team === "A") setWicketsA(addWicket);
    else setWicketsB(addWicket);
  }, [isMatchOver]);

  const handleOver = useCallback((team: "A" | "B") => {
    if (team === "A") setOversA((o) => o + 1);
    else setOversB((o) => o + 1);
  }, []);

  const handleCorrectionRun = useCallback((team: "A" | "B") => {
    if (team === "A") setRunsA((r) => applyScoreDelta(r, -1));
    else setRunsB((r) => applyScoreDelta(r, -1));
  }, []);

  const handleCorrectionWicket = useCallback((team: "A" | "B") => {
    if (team === "A") setWicketsA(correctWicket);
    else setWicketsB(correctWicket);
  }, []);

  const handleCorrectionOver = useCallback((team: "A" | "B") => {
    if (team === "A") setOversA((o) => applyScoreDelta(o, -1));
    else setOversB((o) => applyScoreDelta(o, -1));
  }, []);

  const endInning = () => {
    if (currentInning === 1) {
      setCurrentInning(2);
      setBattingTeam(nextBattingTeam(battingTeam));
    } else {
      finishMatch(getFinalResult(runsA, runsB));
    }
  };

  const resetMatch = useCallback(() => {
    setRunsA(0); setWicketsA(0); setOversA(0);
    setRunsB(0); setWicketsB(0); setOversB(0);
    setCurrentInning(1);
    setBattingTeam(startingBattingTeam);
    setWinner(null);
    setIsMatchOver(false);
  }, [startingBattingTeam]);

  // Innings info and "end of innings": around the teams in portrait, centre column in landscape.
  const inningInfo = (
    <Text style={[styles.info, isLandscape && styles.infoLandscape]}>
      {t("cricket.inning", { n: currentInning, team: battingTeam === "A" ? teamA : teamB })}
    </Text>
  );
  const endInningButton = (
    <View style={styles.infoRow}>
      <TouchableOpacity onPress={endInning}>
        <Text style={styles.btn}>{t("cricket.endInning")}</Text>
      </TouchableOpacity>
      <InfoTip text={t("info.innings_cricket")} testID="info-innings" />
    </View>
  );

  // Android back button: confirm before leaving a match in progress.
  useConfirmLeave(runsA > 0 || runsB > 0 || wicketsA > 0 || wicketsB > 0 || oversA > 0 || oversB > 0 || currentInning === 2);

  return (
    <ScoreScreen style={[styles.container, isLandscape && styles.containerLandscape]}>
      <ScoreZoom visible={zoom.visible} onClose={zoom.close} scores={[`${runsA}/${wicketsA}`, `${runsB}/${wicketsB}`]} isLandscape={isLandscape} flipped={isFlipped} />
      <SportTutorial sport="cricket" visible={tutorial.visible} onClose={tutorial.close} />
      <ResumeModal
        visible={hasSavedScore}
        onResume={handleResume}
        onDiscard={clearSave}
      />

      <ScoreHeader
        icon={<MaterialCommunityIcons name="cricket" size={26} color={c.scoreText} />}
        onMenu={() => setShowModal(true)}
      />

      {/* MODAL paramètres */}
      <SettingsModal onTutorial={tutorial.replay} visible={showModal} onClose={() => setShowModal(false)} onReset={resetMatch}>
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
        <Text style={styles.inputTitle}>{t("settings.battingFirst")}</Text>
        <View style={styles.teamSelector}>
          <TouchableOpacity
            style={[styles.selectorBtn, startingBattingTeam === "A" && styles.selectorActive]}
            onPress={() => { setStartingBattingTeam("A"); setBattingTeam("A"); setCurrentInning(1); }}
          >
            <Text style={styles.selectorText}>{teamA}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.selectorBtn, startingBattingTeam === "B" && styles.selectorActive]}
            onPress={() => { setStartingBattingTeam("B"); setBattingTeam("B"); setCurrentInning(1); }}
          >
            <Text style={styles.selectorText}>{teamB}</Text>
          </TouchableOpacity>
        </View>
      </SettingsModal>

      {/* Modal gagnant */}
      <Modal statusBarTranslucent navigationBarTranslucent visible={!!winner} transparent animationType="fade">
        <Pressable style={styles.modalOverlay} onPress={() => setWinner(null)}>
          <Pressable style={styles.modalBox} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>
              {winner === "draw" ? t("cricket.draw") : t("cricket.winner", { team: winner === "A" ? teamA : teamB })}
            </Text>
            <TouchableOpacity
              style={styles.newGameBtn}
              onPress={() => { resetMatch(); setWinner(null); }}
            >
              <Text style={styles.newGameText}>{t("common.newGame")}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setWinner(null)}>
              <Text style={styles.closeText}>{t("common.close")}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {!isLandscape && inningInfo}

      <View style={isLandscape ? [styles.teamsRowLandscape, isFlipped && flippedRow] : styles.teamsColumn}>
        <TeamPanel
          side="A"
          isLandscape={isLandscape}
          flipped={isFlipped}
          title={<Text style={styles.teamName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{teamA}</Text>}
          score={
            isLandscape ? (
              <Text style={[styles.score, { fontSize: scoreFont * 0.6 }]} numberOfLines={1} adjustsFontSizeToFit onLongPress={zoom.open} accessibilityHint={t("zoom.hint")}>{runsA}/{wicketsA}</Text>
            ) : (
              <Text style={styles.score} numberOfLines={1} adjustsFontSizeToFit onLongPress={zoom.open} accessibilityHint={t("zoom.hint")}>🏏 {runsA}/{wicketsA} ({oversA})</Text>
            )
          }
          meta={isLandscape && <Text style={styles.oversLabel}>{t("cricket.overs", { count: oversA })}</Text>}
          actions={battingTeam === "A" && (
            <>
              <View style={[styles.controls, isLandscape && styles.controlsLandscape]}>
                <TouchableOpacity onPress={() => handleRun("A", 1)}><Text style={styles.btn}>+1</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => handleRun("A", 4)}><Text style={styles.btn}>+4</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => handleRun("A", 6)}><Text style={styles.btn}>+6</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => handleWicket("A")}>
                  <MaterialCommunityIcons name="cricket" size={28} color={c.scoreText} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleOver("A")}><Text style={styles.btn}>{t("cricket.over")}</Text></TouchableOpacity>
              </View>
              <View style={[styles.corrections, isLandscape && styles.controlsLandscape]}>
                <TouchableOpacity onPress={() => handleCorrectionRun("A")} style={styles.corrBtn}>
                  <MaterialCommunityIcons name="eraser" size={18} color={c.scoreMuted} />
                  <Text style={styles.corrLabel}>{t("cricket.fixRun")}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleCorrectionWicket("A")} style={styles.corrBtn}>
                  <MaterialCommunityIcons name="eraser" size={18} color={c.scoreMuted} />
                  <Text style={styles.corrLabel}>{t("cricket.fixWicket")}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleCorrectionOver("A")} style={styles.corrBtn}>
                  <MaterialCommunityIcons name="eraser" size={18} color={c.scoreMuted} />
                  <Text style={styles.corrLabel}>{t("cricket.fixOver")}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        />
        {isLandscape && (
          <View style={styles.centerCol}>
            {inningInfo}
            {endInningButton}
          </View>
        )}
        <TeamPanel
          side="B"
          isLandscape={isLandscape}
          flipped={isFlipped}
          title={<Text style={styles.teamName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{teamB}</Text>}
          score={
            isLandscape ? (
              <Text style={[styles.score, { fontSize: scoreFont * 0.6 }]} numberOfLines={1} adjustsFontSizeToFit onLongPress={zoom.open} accessibilityHint={t("zoom.hint")}>{runsB}/{wicketsB}</Text>
            ) : (
              <Text style={styles.score} numberOfLines={1} adjustsFontSizeToFit onLongPress={zoom.open} accessibilityHint={t("zoom.hint")}>🏏 {runsB}/{wicketsB} ({oversB})</Text>
            )
          }
          meta={isLandscape && <Text style={styles.oversLabel}>{t("cricket.overs", { count: oversB })}</Text>}
          actions={battingTeam === "B" && (
            <>
              <View style={[styles.controls, isLandscape && styles.controlsLandscape]}>
                <TouchableOpacity onPress={() => handleRun("B", 1)}><Text style={styles.btn}>+1</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => handleRun("B", 4)}><Text style={styles.btn}>+4</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => handleRun("B", 6)}><Text style={styles.btn}>+6</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => handleWicket("B")}>
                  <MaterialCommunityIcons name="cricket" size={28} color={c.scoreText} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleOver("B")}><Text style={styles.btn}>{t("cricket.over")}</Text></TouchableOpacity>
              </View>
              <View style={[styles.corrections, isLandscape && styles.controlsLandscape]}>
                <TouchableOpacity onPress={() => handleCorrectionRun("B")} style={styles.corrBtn}>
                  <MaterialCommunityIcons name="eraser" size={18} color={c.scoreMuted} />
                  <Text style={styles.corrLabel}>{t("cricket.fixRun")}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleCorrectionWicket("B")} style={styles.corrBtn}>
                  <MaterialCommunityIcons name="eraser" size={18} color={c.scoreMuted} />
                  <Text style={styles.corrLabel}>{t("cricket.fixWicket")}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleCorrectionOver("B")} style={styles.corrBtn}>
                  <MaterialCommunityIcons name="eraser" size={18} color={c.scoreMuted} />
                  <Text style={styles.corrLabel}>{t("cricket.fixOver")}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        />
      </View>

      {!isLandscape && endInningButton}
    </ScoreScreen>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    infoRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  container: {
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  containerLandscape: { paddingHorizontal: 12, paddingBottom: 6 },
  teamsColumn: { flex: 1, alignSelf: "stretch", justifyContent: "space-around", gap: 10 },
  teamsRowLandscape: { flex: 1, alignSelf: "stretch", flexDirection: "row", gap: 16, paddingBottom: 8 },
  centerCol: { justifyContent: "center", alignItems: "center", gap: 16, maxWidth: "28%" },
  teamName: { color: c.scoreText, fontSize: 24, fontWeight: "bold" },
  score: { color: c.scoreText, fontSize: 28 },
  oversLabel: { color: c.scoreMuted, fontSize: 16 },
  controls: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  controlsLandscape: { marginTop: 0, maxWidth: "100%" },
  btn: {
    color: c.text,
    backgroundColor: c.control,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    fontSize: 16,
  },
  info: { color: c.scoreMuted, fontSize: 18, marginBottom: 10 },
  infoLandscape: { marginBottom: 0, textAlign: "center" },
  corrections: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  corrBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: c.subtle,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  corrLabel: { color: c.scoreMuted, fontSize: 12, fontWeight: "600" },
  inputTitle: { fontSize: 12, color: c.text, marginBottom: 6, textAlign: "center" },
  input: {
    backgroundColor: c.input,
    color: c.text,
    padding: 10,
    borderRadius: 6,
    marginBottom: 10,
    width: "100%",
  },
  teamSelector: { flexDirection: "row", gap: 10, marginBottom: 12, width: "100%" },
  selectorBtn: {
    flex: 1,
    padding: 10,
    backgroundColor: c.control,
    borderRadius: 6,
    alignItems: "center",
  },
  selectorActive: { backgroundColor: "#1a7a3a", borderWidth: 1, borderColor: "#4caf50" },
  selectorText: { color: c.text, fontSize: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: "center",
    alignItems: "center",
  },
  modalBox: {
    backgroundColor: c.surface,
    padding: 24,
    borderRadius: 16,
    width: "80%",
    alignItems: "center",
  },
  modalTitle: { fontSize: 22, color: c.text, marginBottom: 20, textAlign: "center" },
  newGameBtn: {
    backgroundColor: "#4caf50",
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
    marginBottom: 12,
    width: "100%",
    alignItems: "center",
  },
  newGameText: { color: c.onAccent, fontSize: 18, fontWeight: "bold" },
  closeText: { color: c.muted, fontSize: 16, textDecorationLine: "underline" },
});
