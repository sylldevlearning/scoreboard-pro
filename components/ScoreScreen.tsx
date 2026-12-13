import type { ReactNode } from "react";
import { View, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import ImmersiveMode from "@/components/ImmersiveMode";
import { useSafePadding } from "@/hooks/useSafePadding";
import { useThemedStyles, type Theme } from "@/theme";

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Root of every score screen: full screen (status and navigation bars hidden)
 * and kept inside the safe area plus SAFE_MARGIN on every side, so nothing
 * goes under a notch, a punch-hole camera, a rounded corner or the
 * navigation bar, whichever way the phone is held. Its background is the
 * score background colour chosen in the settings (the theme's by default).
 */
export default function ScoreScreen({ children, style }: Props) {
  const styles = useThemedStyles(makeStyles);
  const padding = useSafePadding();
  return (
    <View style={[styles.root, padding, style]} testID="score-screen">
      <ImmersiveMode />
      {children}
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.scoreBackground },
  });
