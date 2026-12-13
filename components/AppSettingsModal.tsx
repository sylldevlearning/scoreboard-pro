import { Modal, Pressable, Text, ScrollView, StyleSheet } from "react-native";
import { useAppSettings } from "@/contexts/AppSettings";
import ThemeSelector from "@/components/ThemeSelector";
import ScoreColorPicker from "@/components/ScoreColorPicker";
import LanguageSelector from "@/components/LanguageSelector";
import { useThemedStyles, type Theme } from "@/theme";
import { t } from "@/i18n";
import { useSafePadding } from "@/hooks/useSafePadding";

type Props = { visible: boolean; onClose: () => void };

/** App-wide settings, opened from the home screen. */
export default function AppSettingsModal({ visible, onClose }: Props) {
  const styles = useThemedStyles(makeStyles);
  const safePadding = useSafePadding();
  const { update } = useAppSettings();
  const replayTutorial = () => {
    onClose();
    update({ onboardingDone: false });
  };
  return (
    <Modal statusBarTranslucent navigationBarTranslucent visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.overlay, safePadding]} onPress={onClose}>
        <Pressable style={styles.box} onPress={(e) => e.stopPropagation()}>
          {/* Scrolls when it doesn't fit (small phone, landscape). */}
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            <Text style={styles.title}>{t("home.appSettings")}</Text>
            <LanguageSelector />
            <ThemeSelector />
            <ScoreColorPicker />
            <Pressable style={styles.replay} onPress={replayTutorial} accessibilityRole="button">
              <Text style={styles.replayText}>🎓 {t("onboarding.replay")}</Text>
            </Pressable>
          </ScrollView>
          <Pressable style={styles.close} onPress={onClose} accessibilityRole="button">
            <Text style={styles.closeText}>{t("common.close")}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    overlay: { flex: 1, backgroundColor: c.overlay, justifyContent: "center", alignItems: "center" },
    box: { backgroundColor: c.surface, padding: 20, borderRadius: 12, width: "88%", maxWidth: 480, maxHeight: "100%", gap: 8 },
    scroll: { flexGrow: 0 },
    scrollContent: { gap: 8 },
    title: { fontSize: 22, color: c.text, textAlign: "center", marginBottom: 4 },
    close: { alignSelf: "center", minHeight: 44, minWidth: 120, justifyContent: "center", alignItems: "center", backgroundColor: c.control, borderRadius: 8, marginTop: 8 },
    closeText: { color: c.text, fontSize: 16 },
    replay: { minHeight: 44, justifyContent: "center" },
    replayText: { color: c.text, fontSize: 15, textDecorationLine: "underline" },
  });
