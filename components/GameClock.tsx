import { useEffect, useRef, type ReactNode } from "react";
import { View, Text, TouchableOpacity, Animated, StyleSheet } from "react-native";
import { formatClock } from "@/hooks/useScoreLayout";
import { t } from "@/i18n";
import { useThemedStyles, type Theme } from "@/theme";
import InfoTip from "@/components/InfoTip";

type Props = {
  /** Seconds shown: left (countdown) or played (football, rugby: count-up). */
  seconds: number;
  /** Digits size, from useScoreLayout: bigger than the scores. */
  fontSize: number;
  /** The clock is counting down. */
  running?: boolean;
  /** Stopped mid-period: the digits blink so the pause can't be missed. */
  paused?: boolean;
  /** Shows the ⏸ / ▶ button before the digits: pause, resume or start. */
  onToggle?: () => void;
  /** Line above the digits (hockey: the period). */
  label?: ReactNode;
  /** Row under the digits (hockey: next period). */
  controls?: ReactNode;
  /** Label and controls in a column beside the digits instead of above / under (landscape). */
  horizontal?: boolean;
  /** Small item beside the digits (the added-time counter); under them when extraBelow. */
  extra?: ReactNode;
  extraBelow?: boolean;
  /** End of the period (football): the digits turn red and blink. */
  alert?: boolean;
  /** Text of the ⓘ next to ⏸ / ▶ (the generic clock explanation by default). */
  info?: string;
};

/** Paused clock: fades in and out, once per second. */
export const PAUSE_BLINK_MS = 500;

/**
 * The match clock, the biggest text on the screen: during a match players
 * look at the clock more than at the score. Tabular digits so it doesn't
 * jiggle every second; shrinks to fit rather than overflow.
 */
export default function GameClock({
  seconds, fontSize, running = false, paused = false, onToggle, label, controls, horizontal = false, extra, extraBelow = false,
  alert = false, info,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!paused && !alert) {
      opacity.setValue(1);
      return;
    }
    const blink = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.25, duration: PAUSE_BLINK_MS, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: PAUSE_BLINK_MS, useNativeDriver: true }),
      ]),
    );
    blink.start();
    return () => {
      blink.stop();
      opacity.setValue(1);
    };
  }, [paused, alert, opacity]);

  const side = label || controls ? (
    <View style={horizontal ? styles.side : styles.stacked}>
      {label}
      {horizontal ? controls : null}
    </View>
  ) : null;

  const toggleLabel = running ? t("clock.pause") : paused ? t("clock.resume") : t("clock.start");

  return (
    <View style={[styles.block, horizontal && styles.blockHorizontal]} accessibilityRole="timer">
      {horizontal ? null : side}
      <View style={styles.row}>
        {onToggle && (
          <TouchableOpacity
            onPress={onToggle}
            style={[styles.toggle, running && styles.toggleRunning]}
            accessibilityRole="button"
            accessibilityLabel={toggleLabel}
            testID="clock-toggle"
          >
            <Text style={[styles.toggleText, { fontSize: Math.max(24, fontSize * 0.4) }]}>{running ? "⏸" : "▶"}</Text>
          </TouchableOpacity>
        )}
        {onToggle && (
          <View style={styles.info}>
            <InfoTip text={info ?? t("info.clock")} testID="info-clock" />
          </View>
        )}
        <Animated.Text
          style={[styles.digits, paused && styles.digitsPaused, alert && styles.digitsAlert, { fontSize, lineHeight: fontSize * 1.15, opacity }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          accessibilityState={{ disabled: paused }}
          accessibilityLiveRegion={alert ? "assertive" : "none"}
          testID="clock-digits"
        >
          {formatClock(seconds)}
        </Animated.Text>
        {extraBelow ? null : extra}
      </View>
      {extraBelow ? extra : null}
      {horizontal ? side : controls}
    </View>
  );
}

const makeStyles = (c: Theme) =>
  StyleSheet.create({
    block: { alignItems: "center", justifyContent: "center", alignSelf: "stretch" },
    blockHorizontal: { flexDirection: "row", gap: 12 },
    stacked: { alignItems: "center" },
    side: { alignItems: "center", gap: 6 },
    row: { flexDirection: "row", alignItems: "center", justifyContent: "center", maxWidth: "100%" },
    toggle: { minWidth: 48, minHeight: 48, alignItems: "center", justifyContent: "center", marginRight: 8, borderRadius: 24 },
    toggleRunning: { opacity: 0.85 },
    info: { marginRight: 6, marginLeft: -4 },
    toggleText: { color: "#2ecc71", fontWeight: "bold" },
    digits: { color: c.scoreText, fontWeight: "900", fontVariant: ["tabular-nums"], flexShrink: 1 },
    // Paused: also struck by a thin underline, visible even mid-blink.
    digitsPaused: { textDecorationLine: "underline" },
    digitsAlert: { color: "#e53935" },
  });
