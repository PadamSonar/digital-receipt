import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/contexts/ThemeContext";
import { typography, spacing } from "@/src/theme";

type Props = {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  testID?: string;
};

export default function Empty({ icon = "leaf-outline", title, subtitle, testID }: Props) {
  const { colors } = useTheme();
  return (
    <View testID={testID} style={styles.wrap}>
      <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name={icon} size={28} color={colors.primary} />
      </View>
      <Text style={[typography.h3, { color: colors.textMain, marginTop: spacing.md, textAlign: "center" }]}>{title}</Text>
      {subtitle ? (
        <Text style={[typography.body, { color: colors.textMuted, marginTop: 6, textAlign: "center" }]}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", padding: spacing.xl },
  iconBox: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
});
