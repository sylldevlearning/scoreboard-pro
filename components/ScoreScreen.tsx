import type { ReactNode } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ImmersiveMode from "@/components/ImmersiveMode";
import { useThemedStyles, type Theme } from "@/theme";

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Root of every score screen: full screen (status and navigation bars hidden)
 * and kept inside the safe area, so nothing goes under a camera cutout or a
 * rounded corner, whichever way the phone is held. Replaces the fixed top
 * paddings the screens used to have.
 */
export default function ScoreScreen({ children, style }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <SafeAreaView style={[styles.root, style]} edges={["top", "bottom", "left", "right"]}>
      <ImmersiveMode />
      {children}
    </SafeAreaView>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background },
});
