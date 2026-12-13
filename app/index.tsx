import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, type Href } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useMemo, useState } from "react";
import { deviceSportOrder, type SportKey } from "@/utils/sportOrder";
import { usePrivacyOptions } from "@/hooks/usePrivacyOptions";
import AppSettingsModal from "@/components/AppSettingsModal";
import { t } from "@/i18n";
import { useThemedStyles, type Theme } from "@/theme";

/** Card picture per sport; their order depends on the phone's country (deviceSportOrder). */
const SPORT_IMAGES: Record<SportKey, number> = {
  volleyball: require("../assets/sports/volleyball.jpg"),
  hockey: require("../assets/sports/hockey.jpg"),
  tennis: require("../assets/sports/tennis1.jpg"),
  rugby: require("../assets/sports/rugby.jpg"),
  football: require("../assets/sports/football.jpg"),
  basketball: require("../assets/sports/basketball.jpg"),
  cricket: require("../assets/sports/cricket.jpg"),
  baseball: require("../assets/sports/baseball.jpg"),
};

export default function HomeScreen() {
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const privacy = usePrivacyOptions();
  const [showSettings, setShowSettings] = useState(false);
  const sports = useMemo(() => deviceSportOrder().map((key) => ({ key, image: SPORT_IMAGES[key] })), []);

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      {/* Fixed header */}
      <View style={styles.header}>
        <Text style={styles.title}>{t("home.title")}</Text>
        <TouchableOpacity
          style={styles.gear}
          onPress={() => setShowSettings(true)}
          accessibilityRole="button"
          accessibilityLabel={t("home.appSettings")}
        >
          <Text style={styles.gearText}>⚙️</Text>
        </TouchableOpacity>
      </View>
      <AppSettingsModal visible={showSettings} onClose={() => setShowSettings(false)} />

      {/* Scrollable content */}
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {sports.map((sport) => (
          <TouchableOpacity
            key={sport.key}
            style={styles.card}
            testID={`sport-${sport.key}`}
            onPress={() => router.push(`/${sport.key}/score` as Href)}
          >
            <Image source={sport.image} style={styles.image} />
            <LinearGradient
              colors={["transparent", "rgba(0,0,0,0.7)"]}
              style={styles.overlay}
            >
              <Text style={styles.label}>{t(`sports.${sport.key}`)}</Text>
            </LinearGradient>
          </TouchableOpacity>
        ))}

        {/* GDPR: lets users change their ads consent (shown only where required). */}
        {privacy.isRequired && (
          <TouchableOpacity
            style={styles.privacyBtn}
            onPress={privacy.show}
            accessibilityRole="button"
          >
            <Text style={styles.privacyText}>{t("home.privacySettings")}</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.background,
  },
  header: {
    paddingVertical: 20,
    paddingHorizontal: 20,
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    zIndex: 100,
  },
  gear: { position: "absolute", right: 16, top: 0, bottom: 0, minWidth: 48, justifyContent: "center", alignItems: "center" },
  gearText: { fontSize: 26 },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: c.text,
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },
  scrollContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: c.surface,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  image: {
    width: "100%",
    height: 160,
    resizeMode: "cover",
  },
  overlay: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    padding: 12,
  },

  privacyBtn: {
    alignSelf: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: "center",
  },
  privacyText: {
    color: c.muted,
    fontSize: 14,
    textDecorationLine: "underline",
  },
  label: {
    color: c.onAccent,
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    textTransform: "uppercase",
  },
});
