import { useRef, useState } from "react";
import { Modal, Pressable, Text, View, StyleSheet, useWindowDimensions } from "react-native";
import { useTheme } from "@/theme";
import { t } from "@/i18n";

type Props = { text: string; testID?: string };

const BUBBLE_W = 260;

/**
 * Small ⓘ next to a control that isn't obvious: a tap shows a short
 * explanation in a bubble beside it; a tap anywhere closes it.
 */
export default function InfoTip({ text, testID = "info-tip" }: Props) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const icon = useRef<View>(null);
  const [visible, setVisible] = useState(false);
  // Where the icon is on the screen; until measured, the bubble is centred.
  const [anchor, setAnchor] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const open = () => {
    setAnchor(null);
    setVisible(true);
    icon.current?.measureInWindow?.((x, y, w, h) => setAnchor({ x, y, w, h }));
  };
  const close = () => setVisible(false);

  // Under the icon, or above it in the lower half; kept inside the screen.
  const below = anchor ? anchor.y < height / 2 : true;
  const left = anchor ? Math.max(12, Math.min(width - BUBBLE_W - 12, anchor.x + anchor.w / 2 - BUBBLE_W / 2)) : 12;
  const vertical = anchor
    ? below ? { top: anchor.y + anchor.h + 6 } : { bottom: height - anchor.y + 6 }
    : { top: height / 2 - 40 };

  return (
    <>
      <Pressable
        ref={icon}
        onPress={open}
        hitSlop={12}
        style={styles.icon}
        accessibilityRole="button"
        accessibilityLabel={t("info.label")}
        accessibilityHint={text}
        testID={testID}
      >
        <Text style={[styles.iconText, { color: theme.scoreMuted, borderColor: theme.scoreMuted }]}>i</Text>
      </Pressable>
      <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} testID={`${testID}-backdrop`} accessibilityLabel={t("common.close")}>
          <View
            style={[styles.bubble, vertical, { left, width: BUBBLE_W, backgroundColor: theme.surface, borderColor: theme.border }]}
            accessibilityRole="alert"
            testID={`${testID}-bubble`}
          >
            <Text style={[styles.text, { color: theme.text }]}>{text}</Text>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  icon: { width: 26, height: 26, alignItems: "center", justifyContent: "center" },
  iconText: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, textAlign: "center", fontSize: 13, lineHeight: 17, fontWeight: "bold", fontStyle: "italic" },
  bubble: { position: "absolute", borderRadius: 10, borderWidth: 1, padding: 12, elevation: 6, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
  text: { fontSize: 15, lineHeight: 21 },
});
