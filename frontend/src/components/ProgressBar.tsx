import React from "react";
import { View, StyleSheet } from "react-native";
import { useTheme } from "@/src/contexts/ThemeContext";

type Props = {
  value: number; // 0-1+
  height?: number;
  color?: string;
  trackColor?: string;
  testID?: string;
};

export default function ProgressBar({ value, height = 8, color, trackColor, testID }: Props) {
  const { colors } = useTheme();
  const pct = Math.max(0, Math.min(1, value));
  let fill = color;
  if (!fill) {
    if (value >= 1) fill = colors.danger;
    else if (value >= 0.8) fill = colors.warning;
    else fill = colors.primary;
  }
  return (
    <View
      testID={testID}
      style={[styles.track, { backgroundColor: trackColor || colors.surfaceAlt, height, borderRadius: height / 2 }]}
    >
      <View style={{ width: `${pct * 100}%`, height, backgroundColor: fill, borderRadius: height / 2 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: "100%", overflow: "hidden" },
});
