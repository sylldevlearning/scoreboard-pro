import { useRouter } from "expo-router";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { t } from "@/i18n";
import { useThemedStyles, type Theme } from "@/theme";

export default function ErrorBoundary({ error }: { error: Error }) {
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t("error.title")}</Text>
      <Text style={styles.message}>{error.message}</Text>
      <TouchableOpacity style={styles.btn} onPress={() => router.replace("/" as any)}>
        <Text style={styles.btnText}>{t("error.backHome")}</Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
  },
  title: {
    color: c.text,
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 16,
    textAlign: "center",
  },
  message: {
    color: c.muted,
    fontSize: 14,
    marginBottom: 32,
    textAlign: "center",
  },
  btn: {
    backgroundColor: c.input,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  btnText: {
    color: c.text,
    fontSize: 16,
  },
});
