import type { ReactNode } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import ImmersiveMode from "@/components/ImmersiveMode";
import { useAppSettings } from "@/contexts/AppSettings";
import { useThemedStyles, type Theme } from "@/theme";
import { sportGradient, type Sport } from "@/theme/sportBackgrounds";

type Props = {
  /** Draws the sport's background gradient (unless turned off in the settings). */
  sport?: Sport;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Root of every score screen: full screen (status and navigation bars hidden)
 * and kept inside the safe area, so nothing goes under a camera cutout or a
 * rounded corner, whichever way the phone is held. Replaces the fixed top
 * paddings the screens used to have.
 */
export default function ScoreScreen({ sport, children, style }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { settings, theme } = useAppSettings();
  const gradient = sport && settings.sportBackgrounds ? sportGradient(sport, theme.name) : null;

  return (
    <SafeAreaView style={[styles.root, style]} edges={["top", "bottom", "left", "right"]}>
      {gradient && (
        <LinearGradient
          colors={gradient}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          testID="sport-background"
        />
      )}
      <ImmersiveMode />
      {children}
    </SafeAreaView>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.background },
  });
