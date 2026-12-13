import { useEffect, useState } from "react";
import { Modal, View, Text, TextInput, Pressable, ScrollView, StyleSheet } from "react-native";
import HslSlider from "@/components/HslSlider";
import ScorePreview from "@/components/ScorePreview";
import { useThemedStyles, type Theme } from "@/theme";
import { MIN_SCORE_CONTRAST, contrastRatio, hexToHsl, hslToHex, normalizeHexColor, type Hsl } from "@/theme/scoreColors";
import { t } from "@/i18n";
import { useSafePadding } from "@/hooks/useSafePadding";

type Props = {
  visible: boolean;
  /** What is being picked (shown as the title). */
  title: string;
  /** Picking the text colour (true) or the background colour (false). */
  forText: boolean;
  /** Colour shown when the dialog opens. */
  initial: string;
  /** The other colour (background when picking the text, and back). */
  other: string;
  onCancel: () => void;
  onConfirm: (hex: string) => void;
};

/**
 * Full colour picker: hue, saturation and lightness sliders plus a colour
 * code field, with a live preview of the score. "Confirm" stays disabled
 * while the colour is too close to the other one: the score text must
 * never be invisible.
 */
export default function ColorPickerModal({ visible, title, forText, initial, other, onCancel, onConfirm }: Props) {
  const styles = useThemedStyles(makeStyles);
  const safePadding = useSafePadding();
  const [hsl, setHsl] = useState<Hsl>(() => hexToHsl(initial));
  const [code, setCode] = useState(initial);

  useEffect(() => {
    if (visible) {
      setHsl(hexToHsl(initial));
      setCode(initial);
    }
  }, [visible, initial]);

  const hex = hslToHex(hsl);
  const bg = forText ? other : hex;
  const fg = forText ? hex : other;
  const ratio = contrastRatio(bg, fg);
  const tooClose = ratio < MIN_SCORE_CONTRAST;

  const change = (patch: Partial<Hsl>) => {
    const next = { ...hsl, ...patch };
    setHsl(next);
    setCode(hslToHex(next));
  };

  const onCode = (text: string) => {
    setCode(text);
    const parsed = normalizeHexColor(text);
    if (parsed && text.replace("#", "").trim().length === 6) setHsl(hexToHsl(parsed));
  };

  const hueTrack = ["#ff0000", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff", "#ff0000"] as const;
  const satTrack = [hslToHex({ ...hsl, s: 0 }), hslToHex({ ...hsl, s: 100 })] as const;
  const ligTrack = ["#000000", hslToHex({ ...hsl, l: 50 }), "#ffffff"] as const;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onCancel}>
      <Pressable style={[styles.overlay, safePadding]} onPress={onCancel}>
        <Pressable style={styles.box} onPress={(e) => e?.stopPropagation?.()}>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            <Text style={styles.title}>{title}</Text>

            <Text style={styles.previewLabel}>{t("scoreColors.preview")}</Text>
            <ScorePreview background={bg} text={fg} testID="color-picker-preview" />

            <HslSlider label={t("scoreColors.hue")} value={hsl.h} max={360} step={10} track={hueTrack} onChange={(h) => change({ h })} testID="slider-hue" />
            <HslSlider label={t("scoreColors.saturation")} value={hsl.s} max={100} track={satTrack} onChange={(s) => change({ s })} testID="slider-saturation" />
            <HslSlider label={t("scoreColors.lightness")} value={hsl.l} max={100} track={ligTrack} onChange={(l) => change({ l })} testID="slider-lightness" />

            <View style={styles.codeRow}>
              <Text style={styles.codeLabel}>{t("scoreColors.hex")}</Text>
              <TextInput
                value={code}
                onChangeText={onCode}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={7}
                style={styles.codeInput}
                accessibilityLabel={t("scoreColors.hex")}
              />
              <View style={[styles.swatch, { backgroundColor: hex }]} />
            </View>

            {tooClose && (
              <View style={styles.warningBox} testID="color-picker-too-close" accessibilityRole="alert">
                <Text style={styles.warning}>⚠️ {t("scoreColors.tooClose")}</Text>
                <Text style={styles.warningRatio}>
                  {t("scoreColors.contrast", { ratio: ratio.toFixed(1), min: MIN_SCORE_CONTRAST })}
                </Text>
              </View>
            )}

            <View style={styles.buttons}>
              <Pressable style={styles.cancel} onPress={onCancel} accessibilityRole="button">
                <Text style={styles.cancelText}>{t("common.cancel")}</Text>
              </Pressable>
              <Pressable
                style={[styles.confirm, tooClose && styles.disabled]}
                onPress={() => !tooClose && onConfirm(hex)}
                disabled={tooClose}
                accessibilityRole="button"
                accessibilityState={{ disabled: tooClose }}
                testID="color-picker-confirm"
              >
                <Text style={styles.confirmText}>{t("common.confirm")}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    overlay: { flex: 1, backgroundColor: c.overlay, justifyContent: "center", alignItems: "center" },
    box: { backgroundColor: c.surface, borderRadius: 12, width: "90%", maxWidth: 460, maxHeight: "100%" },
    scroll: { flexGrow: 0 },
    content: { padding: 20, gap: 8 },
    title: { color: c.text, fontSize: 20, textAlign: "center", marginBottom: 4 },
    previewLabel: { color: c.muted, fontSize: 13, textTransform: "uppercase", letterSpacing: 0.5 },
    codeRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
    codeLabel: { color: c.muted, fontSize: 14 },
    codeInput: { minWidth: 110, minHeight: 40, paddingHorizontal: 10, borderRadius: 6, backgroundColor: c.input, color: c.text },
    swatch: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: c.border },
    warningBox: { borderRadius: 8, borderWidth: 2, borderColor: "#e53935", backgroundColor: "#e5393522", padding: 10, gap: 2 },
    warning: { color: c.text, fontSize: 14, textAlign: "center", fontWeight: "bold" },
    warningRatio: { color: c.text, fontSize: 13, textAlign: "center" },
    buttons: { flexDirection: "row", gap: 12, marginTop: 8 },
    cancel: { flex: 1, minHeight: 48, borderRadius: 8, backgroundColor: c.control, alignItems: "center", justifyContent: "center" },
    cancelText: { color: c.text, fontSize: 16 },
    confirm: { flex: 1, minHeight: 48, borderRadius: 8, backgroundColor: "#4caf50", alignItems: "center", justifyContent: "center" },
    disabled: { opacity: 0.35 },
    confirmText: { color: c.onAccent, fontSize: 16, fontWeight: "bold" },
  });
