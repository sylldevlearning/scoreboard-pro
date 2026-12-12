import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { t } from "@/i18n";

export default function NotFoundScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t("error.notFound")}</Text>

      <Link href="/" style={styles.link}>
        <Text style={styles.linkText}>{t("error.backHome")}</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#000",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  link: {
    marginTop: 15,
    paddingVertical: 15,
  },
  linkText: {
    fontSize: 14,
    color: "#2e78b7",
  },
});
