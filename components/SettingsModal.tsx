import { memo } from "react";
import { Modal, Pressable, View, Text, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import ThemeSelector from "@/components/ThemeSelector";
import ScoreColorPicker from "@/components/ScoreColorPicker";
import { t } from "@/i18n";
import { useThemedStyles, type Theme } from "@/theme";
import { useSafePadding } from "@/hooks/useSafePadding";

type Props = {
  visible: boolean;
  onClose: () => void;
  onReset: () => void;
  /** Shows this sport's tutorial again. */
  onTutorial?: () => void;
  children?: React.ReactNode;
};

function SettingsModal({ visible, onClose, onReset, onTutorial, children }: Props) {
  const styles = useThemedStyles(makeStyles);
  const safePadding = useSafePadding();
  const router = useRouter();

  return (
    <Modal statusBarTranslucent navigationBarTranslucent visible={visible} transparent animationType="fade">
      <Pressable style={[styles.overlay, safePadding]} onPress={onClose}>
        <Pressable style={styles.box} onPress={(e) => e.stopPropagation()}>
          {/* Scrolls when the settings don't fit (landscape on a small phone). */}
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            <Text style={styles.title}>{t("common.settings")}</Text>

            {children}

            {onTutorial && (
              <Pressable
                style={styles.tutorial}
                onPress={() => { onClose(); onTutorial(); }}
                accessibilityRole="button"
                testID="replay-sport-tutorial"
              >
                <Text style={styles.tutorialText}>🎓 {t("tutorial.replay")}</Text>
              </Pressable>
            )}

            <ThemeSelector />
            <ScoreColorPicker />
          </ScrollView>

          <View style={styles.buttons}>
            <Pressable style={styles.btn} onPress={() => router.push("/" as any)} accessibilityRole="button" accessibilityLabel={t("common.home")}>
              <Text style={styles.btnText}>🏠</Text>
            </Pressable>
            <Pressable style={styles.btn} onPress={onReset} accessibilityRole="button" accessibilityLabel={t("common.reset")}>
              <Text style={styles.btnText}>🔁</Text>
            </Pressable>
            <Pressable style={styles.btn} onPress={onClose} accessibilityRole="button" accessibilityLabel={t("common.done")}>
              <Text style={styles.btnText}>✅</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default memo(SettingsModal);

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
    padding: 20,
    borderRadius: 12,
    width: "80%",
    maxWidth: 560,
    maxHeight: "100%",
  },
  scroll: { flexGrow: 0 },
  tutorial: { minHeight: 44, justifyContent: "center", marginTop: 4 },
  tutorialText: { color: c.text, fontSize: 15, textDecorationLine: "underline" },
  scrollContent: { flexGrow: 0 },
  title: {
    fontSize: 22,
    color: c.text,
    marginBottom: 12,
    textAlign: "center",
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 10,
  },
  btn: {
    fontSize: 20,
    backgroundColor: c.control,
    padding: 10,
    borderRadius: 8,
  },
  btnText: {
    fontSize: 20,
    color: c.text,
  },
});
