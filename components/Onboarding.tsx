import { useRef, useState, type ReactNode } from "react";
import {
  Modal,
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useThemedStyles, type Theme } from "@/theme";
import { TEAM_COLORS } from "@/theme/teamColors";
import { t, type TranslationKey } from "@/i18n";

type Props = {
  visible: boolean;
  /** Called by "Skip" and by the last page's button. */
  onDone: () => void;
};

const SPORT_ICONS = ["🏐", "🏒", "🎾", "🏉", "⚽", "🏀", "🏏", "⚾"];

type Page = { title: TranslationKey; text: TranslationKey; art: (s: Styles) => ReactNode };
type Styles = ReturnType<typeof makeStyles>;

const PAGES: Page[] = [
  {
    title: "onboarding.welcomeTitle",
    text: "onboarding.welcomeText",
    art: (s) => <Image source={require("../assets/images/icon.png")} style={s.logo} accessibilityIgnoresInvertColors />,
  },
  {
    title: "onboarding.sportTitle",
    text: "onboarding.sportText",
    art: (s) => (
      <View style={s.grid}>
        {SPORT_ICONS.map((icon) => (
          <View key={icon} style={s.tile}>
            <Text style={s.tileIcon}>{icon}</Text>
          </View>
        ))}
      </View>
    ),
  },
  {
    title: "onboarding.scoreTitle",
    text: "onboarding.scoreText",
    art: (s) => (
      <View style={s.scoreDemo}>
        <Text style={s.demoScore}>12</Text>
        <Text style={s.demoArrow}>👆 +1</Text>
      </View>
    ),
  },
  {
    title: "onboarding.customTitle",
    text: "onboarding.customText",
    art: (s) => (
      <View style={s.custom}>
        <View style={s.circles}>
          {(["red", "blue", "green", "yellow", "purple"] as const).map((k) => (
            <View key={k} style={[s.circle, { backgroundColor: TEAM_COLORS[k] }]} />
          ))}
        </View>
        <Text style={s.themes}>🌙  ☀️  🔆</Text>
      </View>
    ),
  },
  {
    title: "onboarding.readyTitle",
    text: "onboarding.readyText",
    art: (s) => <Text style={s.trophy}>🏆</Text>,
  },
];

/**
 * First-launch tutorial: 5 pages swiped sideways. "Skip" is always visible;
 * the last page ends with "Let's go!". Shown once, replayable from the app
 * settings (see the root layout).
 */
export default function Onboarding({ visible, onDone }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const scroller = useRef<ScrollView>(null);
  const isLast = page === PAGES.length - 1;

  const goTo = (index: number) => {
    setPage(index);
    scroller.current?.scrollTo({ x: index * width, animated: true });
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
    setPage(Math.min(PAGES.length - 1, Math.max(0, index)));
  };

  const finish = () => {
    onDone();
    setPage(0);
  };

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={finish}>
      <SafeAreaView style={styles.root}>
        <View style={styles.top}>
          <Pressable onPress={finish} style={styles.skip} accessibilityRole="button" testID="onboarding-skip">
            <Text style={styles.skipText}>{t("onboarding.skip")}</Text>
          </Pressable>
        </View>

        <ScrollView
          ref={scroller}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          style={styles.pages}
        >
          {PAGES.map((p, i) => (
            <View key={p.title} style={[styles.page, { width }]} accessibilityElementsHidden={i !== page}>
              <View style={styles.art}>{p.art(styles)}</View>
              <Text style={styles.title}>{t(p.title)}</Text>
              <Text style={styles.text}>{t(p.text)}</Text>
            </View>
          ))}
        </ScrollView>

        <View style={styles.bottom}>
          <View style={styles.dots} accessibilityLabel={`${page + 1} / ${PAGES.length}`}>
            {PAGES.map((p, i) => (
              <View key={p.title} style={[styles.dot, i === page && styles.dotActive]} />
            ))}
          </View>
          <Pressable
            onPress={isLast ? finish : () => goTo(page + 1)}
            style={styles.next}
            accessibilityRole="button"
            testID="onboarding-next"
          >
            <Text style={styles.nextText}>{t(isLast ? "onboarding.start" : "onboarding.next")}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.background },
    top: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: 12, paddingTop: 8 },
    skip: { minHeight: 44, minWidth: 64, paddingHorizontal: 12, justifyContent: "center", alignItems: "center" },
    skipText: { color: c.muted, fontSize: 16, textDecorationLine: "underline" },
    pages: { flex: 1 },
    page: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, gap: 16 },
    art: { minHeight: 180, alignItems: "center", justifyContent: "center" },
    logo: { width: 140, height: 140, borderRadius: 28 },
    grid: { flexDirection: "row", flexWrap: "wrap", width: 4 * 64, justifyContent: "center" },
    tile: { width: 56, height: 56, margin: 4, borderRadius: 12, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
    tileIcon: { fontSize: 30 },
    scoreDemo: { alignItems: "center" },
    demoScore: { color: c.text, fontSize: 110, fontWeight: "900", fontVariant: ["tabular-nums"] },
    demoArrow: { color: c.text, fontSize: 30, fontWeight: "bold" },
    custom: { alignItems: "center", gap: 16 },
    circles: { flexDirection: "row", gap: 10 },
    circle: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: c.text },
    themes: { fontSize: 40 },
    trophy: { fontSize: 110 },
    title: { color: c.text, fontSize: 26, fontWeight: "bold", textAlign: "center" },
    text: { color: c.muted, fontSize: 17, textAlign: "center", lineHeight: 24, maxWidth: 480 },
    bottom: { paddingHorizontal: 24, paddingBottom: 16, gap: 16, alignItems: "center" },
    dots: { flexDirection: "row", gap: 8 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.border },
    dotActive: { width: 24, backgroundColor: "#4caf50" },
    next: { alignSelf: "stretch", maxWidth: 480, width: "100%", minHeight: 52, borderRadius: 12, backgroundColor: "#4caf50", alignItems: "center", justifyContent: "center" },
    nextText: { color: c.onAccent, fontSize: 18, fontWeight: "bold" },
  });
