import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/contexts/ThemeContext";
import Input from "@/src/components/Input";
import PrimaryButton from "@/src/components/PrimaryButton";
import { spacing, typography } from "@/src/theme";

export default function Forgot() {
  const { colors } = useTheme();
  const router = useRouter();
  const [email, setEmail] = useState("");

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <TouchableOpacity onPress={() => router.back()} style={styles.back}>
            <Ionicons name="chevron-back" size={26} color={colors.textMain} />
          </TouchableOpacity>
          <Text style={[typography.h1, { color: colors.textMain, marginTop: spacing.lg }]}>Reset password</Text>
          <Text style={[typography.bodyLg, { color: colors.textMuted, marginTop: 4, marginBottom: spacing.xl }]}>
            Enter your email and we'll send you reset instructions.
          </Text>
          <Input
            label="Email"
            testID="forgot-email-input"
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            leftIcon={<Ionicons name="mail-outline" size={18} color={colors.textMuted} />}
          />
          <PrimaryButton
            testID="forgot-submit-btn"
            title="Send Reset Link"
            onPress={() => {
              Alert.alert(
                "Check your inbox",
                "If an account exists for this email, you'll receive password reset instructions shortly.",
              );
              router.back();
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.lg, paddingTop: spacing.md },
  back: { width: 44, height: 44, alignItems: "flex-start", justifyContent: "center" },
});
