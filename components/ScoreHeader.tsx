import type { ReactNode } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import OrientationLockButton from "@/components/OrientationLockButton";
import { HEADER_H, HEADER_SIDE_W } from "@/hooks/useScoreLayout";
import { t } from "@/i18n";
import { useThemedStyles, type Theme } from "@/theme";

type Props = {
  /** Sport icon shown next to ☰. */
  icon: ReactNode;
  onMenu: () => void;
  /** Centre of the row (the clock in landscape). */
  center?: ReactNode;
};

/**
 * Top row of a score screen: orientation lock and menu buttons on the right, the
 * same width left empty on the left so that `center` stays centred.
 */
export default function ScoreHeader({ icon, onMenu, center }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <View style={styles.side} />
      <View style={styles.center}>{center}</View>
      <View style={[styles.side, styles.buttons]}>
        <OrientationLockButton />
        <TouchableOpacity
          style={styles.menu}
          onPress={onMenu}
          accessibilityRole="button"
          accessibilityLabel={t("common.settings")}
        >
          {icon}
          <Text style={styles.menuText}>☰</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", minHeight: HEADER_H, paddingHorizontal: 4 },
  side: { width: HEADER_SIDE_W },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  buttons: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end" },
  menu: { flexDirection: "row", alignItems: "center", gap: 4, minWidth: 44, minHeight: 44, justifyContent: "center" },
  menuText: { fontSize: 24, color: c.scoreText },
});
