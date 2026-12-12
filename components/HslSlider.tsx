import { useRef, useState } from "react";
import { View, PanResponder, StyleSheet, type LayoutChangeEvent } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

type Props = {
  label: string;
  value: number;
  max: number;
  /** Colours of the track, left to right (at least 2). */
  track: readonly [string, string, ...string[]];
  onChange: (value: number) => void;
  /** Step for the screen-reader increment / decrement actions. */
  step?: number;
  testID?: string;
};

const THUMB = 28;

/**
 * Horizontal slider drawn over a gradient (hue, saturation or lightness).
 * Drag or tap anywhere on the track; screen readers get increment /
 * decrement actions. Plain JS (PanResponder): no native module needed.
 */
export default function HslSlider({ label, value, max, track, onChange, step = 5, testID }: Props) {
  const [width, setWidth] = useState(0);
  const offset = useRef(0);
  const widthRef = useRef(0);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const emit = (x: number) => {
    const w = widthRef.current;
    if (w <= 0) return;
    onChangeRef.current(Math.round((Math.min(w, Math.max(0, x)) / w) * max));
  };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Don't let the dialog's scroll view steal a horizontal drag.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        offset.current = e.nativeEvent.pageX - e.nativeEvent.locationX;
        emit(e.nativeEvent.locationX);
      },
      onPanResponderMove: (e) => emit(e.nativeEvent.pageX - offset.current),
    }),
  ).current;

  const onLayout = (e: LayoutChangeEvent) => {
    widthRef.current = e.nativeEvent.layout.width;
    setWidth(e.nativeEvent.layout.width);
  };

  const clamp = (v: number) => Math.min(max, Math.max(0, v));

  return (
    <View
      style={styles.hit}
      onLayout={onLayout}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max, now: value }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) =>
        onChange(clamp(value + (e.nativeEvent.actionName === "increment" ? step : -step)))
      }
      testID={testID}
      {...responder.panHandlers}
    >
      <LinearGradient colors={track} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.track} pointerEvents="none" />
      <View
        pointerEvents="none"
        style={[styles.thumb, { left: Math.max(0, (value / max) * width - THUMB / 2) }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // 44 dp touch area around a 16 dp track
  hit: { height: 44, justifyContent: "center" },
  track: { height: 16, borderRadius: 8, borderWidth: 1, borderColor: "#00000055" },
  thumb: {
    position: "absolute",
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: "#fff",
    borderWidth: 3,
    borderColor: "#000",
    top: (44 - THUMB) / 2,
  },
});
