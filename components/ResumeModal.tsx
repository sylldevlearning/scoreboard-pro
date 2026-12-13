import { memo } from "react";
import { View, Text, TouchableOpacity, Modal, StyleSheet } from "react-native";
import { t } from "@/i18n";
import { useThemedStyles, type Theme } from "@/theme";
import { useSafePadding } from "@/hooks/useSafePadding";

type Props = {
  visible: boolean;
  onResume: () => void;
  onDiscard: () => void;
};

function ResumeModal({ visible, onResume, onDiscard }: Props) {
  const styles = useThemedStyles(makeStyles);
  const safePadding = useSafePadding();
  return (
    <Modal statusBarTranslucent navigationBarTranslucent visible={visible} transparent animationType="fade">
      <View style={[styles.overlay, safePadding]}>
        <View style={styles.box}>
          <Text style={styles.title}>{t("resume.title")}</Text>
          <Text style={styles.subtitle}>{t("resume.question")}</Text>
          <View style={styles.row}>
            <TouchableOpacity style={styles.btnYes} onPress={onResume}>
              <Text style={styles.btnText}>{t("common.yes")}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnNo} onPress={onDiscard}>
              <Text style={styles.btnText}>{t("common.no")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default memo(ResumeModal);

const makeStyles = (c: Theme) =>
  StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: "center",
    alignItems: "center",
  },
  box: {
    backgroundColor: c.surface,
    borderRadius: 14,
    padding: 24,
    width: "75%",
    alignItems: "center",
  },
  title: {
    color: c.text,
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    color: c.muted,
    fontSize: 15,
    marginBottom: 20,
    textAlign: "center",
  },
  row: {
    flexDirection: "row",
    gap: 16,
  },
  btnYes: {
    backgroundColor: "#4caf50",
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 8,
  },
  btnNo: {
    backgroundColor: c.control,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 8,
  },
  btnText: {
    color: c.text,
    fontSize: 16,
    fontWeight: "600",
  },
});
