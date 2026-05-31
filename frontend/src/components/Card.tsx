import React from "react";
import { View, StyleSheet, ViewStyle } from "react-native";
import { useTheme } from "@/src/contexts/ThemeContext";
import { radii, spacing } from "@/src/theme";

type Props = {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  padded?: boolean;
  elevated?: boolean;
  testID?: string;
};

export default function Card({ children, style, padded = true, elevated = true, testID }: Props) {
  const { colors, shadowSoft, scheme } = useTheme();
  return (
    <View
      testID={testID}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: scheme === "dark" ? colors.border : "transparent",
          padding: padded ? spacing.lg - 4 : 0,
        },
        elevated && shadowSoft,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.card,
    borderWidth: 1,
  },
});
