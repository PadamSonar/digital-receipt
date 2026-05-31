import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme } from "@/src/contexts/ThemeContext";
import { typography } from "@/src/theme";

type Series = { label: string; values: number[]; color: string };

type Props = {
  labels: string[];
  series: Series[]; // 1 or 2 series; bars are placed side by side
  height?: number;
  testID?: string;
};

export default function BarChart({ labels, series, height = 160, testID }: Props) {
  const { colors } = useTheme();
  const max = Math.max(1, ...series.flatMap((s) => s.values));

  return (
    <View testID={testID}>
      <View style={[styles.chart, { height }]}>
        {labels.map((lab, idx) => (
          <View key={lab + idx} style={styles.col}>
            <View style={styles.bars}>
              {series.map((s) => {
                const h = Math.max(2, (s.values[idx] / max) * (height - 28));
                return (
                  <View
                    key={s.label}
                    style={{
                      width: series.length > 1 ? 10 : 16,
                      height: h,
                      backgroundColor: s.color,
                      borderRadius: 6,
                      marginHorizontal: 2,
                    }}
                  />
                );
              })}
            </View>
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 6 }]} numberOfLines={1}>
              {lab}
            </Text>
          </View>
        ))}
      </View>
      {series.length > 1 && (
        <View style={styles.legend}>
          {series.map((s) => (
            <View key={s.label} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: s.color }]} />
              <Text style={[typography.bodySm, { color: colors.textMuted }]}>{s.label}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  col: { flex: 1, alignItems: "center" },
  bars: { flexDirection: "row", alignItems: "flex-end", height: "100%" },
  legend: { flexDirection: "row", justifyContent: "center", marginTop: 12, gap: 16 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
