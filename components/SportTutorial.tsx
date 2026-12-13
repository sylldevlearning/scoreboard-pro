import { useEffect, useMemo, useState } from "react";
import { Modal, View, Text, Pressable, PanResponder, StyleSheet } from "react-native";
import { useSafePadding } from "@/hooks/useSafePadding";
import { useThemedStyles, type Theme } from "@/theme";
import { SPORT_TUTORIALS, STEP_ICONS } from "@/utils/sportTutorials";
import type { SportKey } from "@/utils/sportOrder";
import { t, type TranslationKey } from "@/i18n";

type Props = { sport: SportKey; visible: boolean; onClose: () => void };

/**
 * Quick tutorial of a sport's controls, over the score screen (semi-transparent
 * overlay): one step at a time, Next / Back buttons or a swipe sideways.
 * "Skip" or the last step closes it.
 */
export default function SportTutorial({ sport, visible, onClose }: Props) {
  const styles = useThemedStyles(makeStyles);
  const safePadding = useSafePadding();
  const steps = SPORT_TUTORIALS[sport];
  const [index, setIndex] = useState(0);

  useEffect(() => { if (visible) setIndex(0); }, [visible]);

  const last = index === steps.length - 1;
  const step = steps[index];
  const next = () => (last ? onClose() : setIndex((i) => Math.min(steps.length - 1, i + 1)));
  const back = () => setIndex((i) => Math.max(0, i - 1));

  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderRelease: (_e, g) => {
          if (g.dx < -50) setIndex((i) => Math.min(steps.length - 1, i + 1));
          else if (g.dx > 50) setIndex((i) => Math.max(0, i - 1));
        },
      }),
    [steps.length],
  );

  const key = (part: "title" | "text") => `tutorial.steps.${step}.${part}` as TranslationKey;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={[styles.overlay, safePadding]} testID="sport-tutorial">
        <View style={styles.card} {...swipe.panHandlers}>
          <Text style={styles.header}>{t("tutorial.title", { sport: t(`sports.${sport}`) })}</Text>
          <Text style={styles.icon}>{STEP_ICONS[step]}</Text>
          <Text style={styles.title} testID="sport-tutorial-title">{t(key("title"))}</Text>
          <Text style={styles.text}>{t(key("text"))}</Text>

          <View style={styles.dots} accessibilityLabel={t("tutorial.step", { n: index + 1, total: steps.length })}>
            {steps.map((s, i) => (
              <View key={s} style={[styles.dot, i === index && styles.dotOn]} />
            ))}
          </View>

          <View style={styles.buttons}>
            {last ? <View style={styles.spacer} /> : (
              <Pressable onPress={onClose} style={styles.link} accessibilityRole="button" testID="sport-tutorial-skip">
                <Text style={styles.linkText}>{t("tutorial.skip")}</Text>
              </Pressable>
            )}
            <View style={styles.nav}>
              {index > 0 && (
                <Pressable onPress={back} style={styles.back} accessibilityRole="button" testID="sport-tutorial-back">
                  <Text style={styles.backText}>{t("tutorial.back")}</Text>
                </Pressable>
              )}
              <Pressable onPress={next} style={styles.next} accessibilityRole="button" testID="sport-tutorial-next">
                <Text style={styles.nextText}>{t(last ? "tutorial.done" : "tutorial.next")}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "center", alignItems: "center" },
    card: { backgroundColor: c.surface, borderRadius: 16, padding: 20, width: "100%", maxWidth: 480, maxHeight: "100%", alignItems: "center", gap: 8 },
    header: { color: c.muted, fontSize: 13, textTransform: "uppercase", letterSpacing: 0.5, textAlign: "center" },
    icon: { fontSize: 44 },
    title: { color: c.text, fontSize: 22, fontWeight: "bold", textAlign: "center" },
    text: { color: c.text, fontSize: 16, lineHeight: 23, textAlign: "center" },
    dots: { flexDirection: "row", gap: 6, marginVertical: 6 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.border },
    dotOn: { width: 22, backgroundColor: "#4caf50" },
    buttons: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", alignSelf: "stretch", gap: 8 },
    spacer: { width: 1 },
    link: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
    linkText: { color: c.muted, fontSize: 15, textDecorationLine: "underline" },
    nav: { flexDirection: "row", gap: 8 },
    back: { minHeight: 44, paddingHorizontal: 14, borderRadius: 8, justifyContent: "center", backgroundColor: c.control },
    backText: { color: c.text, fontSize: 15 },
    next: { minHeight: 44, paddingHorizontal: 18, borderRadius: 8, justifyContent: "center", backgroundColor: "#4caf50" },
    nextText: { color: c.onAccent, fontSize: 16, fontWeight: "bold" },
  });
