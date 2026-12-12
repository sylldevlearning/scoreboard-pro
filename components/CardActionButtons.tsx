import { useState, memo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
} from "react-native";
import type { CardTypeConfig } from "@/hooks/useCardManager";
import { t } from "@/i18n";
import { useThemedStyles, type Theme } from "@/theme";

type Props = {
  team: "A" | "B";
  teamName: string;
  cardTypes: CardTypeConfig[];
  onAddCard: (team: "A" | "B", cardType: string) => void;
};

function CardActionButtons({
  team,
  teamName,
  cardTypes,
  onAddCard,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const [visible, setVisible] = useState(false);
  const [pendingRed, setPendingRed] = useState(false);

  const handleCardPress = (cardType: string) => {
    if (cardType === "red" && !pendingRed) {
      setPendingRed(true);
      return;
    }
    onAddCard(team, cardType);
    setVisible(false);
    setPendingRed(false);
  };

  const handleClose = () => {
    setVisible(false);
    setPendingRed(false);
  };

  return (
    <>
      <TouchableOpacity style={styles.trigger} onPress={() => setVisible(true)} accessibilityRole="button" accessibilityLabel={t("cards.add")}>
        <Text style={styles.triggerText}>🟨+</Text>
      </TouchableOpacity>

      <Modal statusBarTranslucent navigationBarTranslucent visible={visible} transparent animationType="fade">
        <Pressable style={styles.overlay} onPress={handleClose}>
          <Pressable style={styles.box} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.title}>{t("cards.title", { team: teamName })}</Text>

            {pendingRed ? (
              <>
                <Text style={styles.confirmMsg}>{t("cards.confirmExpulsion")}</Text>
                <View style={styles.confirmRow}>
                  <TouchableOpacity
                    style={styles.btnConfirm}
                    onPress={() => handleCardPress("red")}
                  >
                    <Text style={styles.btnConfirmText}>{t("common.confirm")}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.btnCancel}
                    onPress={() => setPendingRed(false)}
                  >
                    <Text style={styles.btnCancelText}>{t("common.cancel")}</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.cardList}>
                {cardTypes.map((ct) => (
                  <TouchableOpacity
                    key={ct.type}
                    style={[styles.cardBtn, { borderColor: ct.color }]}
                    onPress={() => handleCardPress(ct.type)}
                  >
                    <Text style={styles.cardEmoji}>{ct.emoji}</Text>
                    <Text style={styles.cardLabel}>{ct.label}</Text>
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

export default memo(CardActionButtons);

const makeStyles = (c: Theme) =>
  StyleSheet.create({
  trigger: {
    backgroundColor: c.input,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 4,
  },
  triggerText: { fontSize: 13 },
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
  cardList: { gap: 10, marginBottom: 14 },
  cardBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: c.input,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  cardEmoji: { fontSize: 22 },
  cardLabel: { color: c.text, fontSize: 14 },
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
  },
  btnConfirmText: { color: c.onAccent, fontWeight: "bold" },
  btnCancel: {
    flex: 1,
    backgroundColor: c.control,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  btnCancelText: { color: c.text },
  closeTouchable: { alignItems: "center" },
  closeText: { color: c.muted, fontSize: 13, textDecorationLine: "underline" },
});
