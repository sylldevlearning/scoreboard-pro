import { useState, memo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
} from "react-native";
import { t, type TranslationKey } from "@/i18n";
import { useThemedStyles, type Theme } from "@/theme";

export type HockeyPenaltyType = {
  type: string;
  labelKey: TranslationKey;
  /** Minutes shown on the button; undefined: lasts the whole match. */
  minutes: number | undefined;
  seconds: number | undefined;
  color: string;
};

export const HOCKEY_PENALTY_TYPES: HockeyPenaltyType[] = [
  { type: "minor", labelKey: "hockey.minor", minutes: 2, seconds: 120, color: "#f39c12" },
  { type: "major", labelKey: "hockey.major", minutes: 5, seconds: 300, color: "#e74c3c" },
  { type: "misconduct", labelKey: "hockey.misconduct", minutes: 10, seconds: 600, color: "#8e44ad" },
  { type: "match", labelKey: "hockey.matchPenalty", minutes: undefined, seconds: undefined, color: "#c0392b" },
];

type Props = {
  team: "A" | "B";
  teamName: string;
  onAddPenalty: (team: "A" | "B", type: string, seconds: number | undefined) => void;
};

function HockeyPenaltyButtons({ team, teamName, onAddPenalty }: Props) {
  const styles = useThemedStyles(makeStyles);
  const [visible, setVisible] = useState(false);
  const [pendingMatch, setPendingMatch] = useState(false);

  const handlePress = (type: string, seconds: number | undefined) => {
    if (type === "match" && !pendingMatch) {
      setPendingMatch(true);
      return;
    }
    onAddPenalty(team, type, seconds);
    setVisible(false);
    setPendingMatch(false);
  };

  const handleClose = () => {
    setVisible(false);
    setPendingMatch(false);
  };

  return (
    <>
      <TouchableOpacity style={styles.trigger} onPress={() => setVisible(true)}>
        <Text style={styles.triggerText}>{t("hockey.penalty")}</Text>
      </TouchableOpacity>

      <Modal statusBarTranslucent navigationBarTranslucent visible={visible} transparent animationType="fade">
        <Pressable style={styles.overlay} onPress={handleClose}>
          <Pressable style={styles.box} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.title}>{t("hockey.penaltyTitle", { team: teamName })}</Text>

            {pendingMatch ? (
              <>
                <Text style={styles.confirmMsg}>{t("hockey.confirmMatch")}</Text>
                <View style={styles.confirmRow}>
                  <TouchableOpacity
                    style={styles.btnConfirm}
                    onPress={() => handlePress("match", undefined)}
                  >
                    <Text style={styles.btnConfirmText}>{t("common.confirm")}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.btnCancel}
                    onPress={() => setPendingMatch(false)}
                  >
                    <Text style={styles.btnCancelText}>{t("common.cancel")}</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.penaltyList}>
                {HOCKEY_PENALTY_TYPES.map((p) => (
                  <TouchableOpacity
                    key={p.type}
                    style={[styles.penaltyBtn, { borderColor: p.color }]}
                    onPress={() => handlePress(p.type, p.seconds)}
                  >
                    <Text style={[styles.penaltyDuration, { color: p.color }]}>
                      {p.minutes === undefined ? t("hockey.durationMatch") : t("hockey.minutes", { count: p.minutes })}
                    </Text>
                    <Text style={styles.penaltyLabel}>{t(p.labelKey)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <TouchableOpacity onPress={handleClose} style={styles.closeTouchable}>
              <Text style={styles.closeText}>{t("common.close")}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export default memo(HockeyPenaltyButtons);

const makeStyles = (c: Theme) =>
  StyleSheet.create({
  trigger: {
    backgroundColor: "#1a3a7a",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 4,
    minWidth: 44,
    alignItems: "center",
  },
  triggerText: { color: c.onAccent, fontSize: 13, fontWeight: "bold" },
  overlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: "center",
    alignItems: "center",
  },
  box: {
    backgroundColor: c.surface,
    padding: 20,
    borderRadius: 14,
    width: "80%",
    maxWidth: 320,
  },
  title: {
    color: c.text,
    fontSize: 17,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 16,
  },
  penaltyList: { gap: 10, marginBottom: 14 },
  penaltyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: c.input,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 44,
  },
  penaltyDuration: { fontSize: 16, fontWeight: "bold", minWidth: 48 },
  penaltyLabel: { color: c.text, fontSize: 14, flex: 1 },
  confirmMsg: {
    color: c.text,
    fontSize: 15,
    textAlign: "center",
    marginBottom: 16,
  },
  confirmRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  btnConfirm: {
    flex: 1,
    backgroundColor: "#c0392b",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  btnConfirmText: { color: c.onAccent, fontWeight: "bold" },
  btnCancel: {
    flex: 1,
    backgroundColor: c.control,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  btnCancelText: { color: c.text },
  closeTouchable: { alignItems: "center", paddingVertical: 6 },
  closeText: { color: c.muted, fontSize: 13, textDecorationLine: "underline" },
});
