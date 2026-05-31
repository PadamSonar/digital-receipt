import React from "react";
import { View, TextInput, Text, StyleSheet, TextInputProps, ViewStyle } from "react-native";
import { useTheme } from "@/src/contexts/ThemeContext";
import { radii, spacing, typography } from "@/src/theme";

type Props = TextInputProps & {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
};

export default function Input({ label, error, containerStyle, leftIcon, rightIcon, style, ...rest }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[{ marginBottom: spacing.md }, containerStyle]}>
      {label ? <Text style={[typography.bodySm, { color: colors.textMuted, marginBottom: 6 }]}>{label}</Text> : null}
      <View
        style={[
          styles.wrap,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: error ? colors.danger : "transparent",
          },
        ]}
      >
        {leftIcon}
        <TextInput
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.textMain }, style]}
          {...rest}
        />
        {rightIcon}
      </View>
      {error ? <Text style={[typography.bodySm, { color: colors.danger, marginTop: 4 }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radii.input,
    paddingHorizontal: 14,
    height: 52,
    borderWidth: 1,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500",
    paddingVertical: 0,
  },
});
