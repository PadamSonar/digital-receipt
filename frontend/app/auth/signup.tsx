import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/contexts/ThemeContext";
import { useAuth } from "@/src/contexts/AuthContext";
import Input from "@/src/components/Input";
import PrimaryButton from "@/src/components/PrimaryButton";
import { spacing, typography } from "@/src/theme";

export default function Signup() {
  const { colors } = useTheme();
  const router = useRouter();
  const { signupEmail } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setLoading(true);
    const res = await signupEmail(name, email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || "Signup failed");
    } else {
      router.replace("/(tabs)");
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => router.back()} style={styles.back}>
            <Ionicons name="chevron-back" size={26} color={colors.textMain} />
          </TouchableOpacity>
          <Text style={[typography.h1, { color: colors.textMain, marginTop: spacing.lg }]}>Create account</Text>
          <Text style={[typography.bodyLg, { color: colors.textMuted, marginTop: 4, marginBottom: spacing.xl }]}>
            Start your journey to financial clarity
          </Text>

          <Input
            label="Full name"
            testID="signup-name-input"
            placeholder="Your name"
            value={name}
            onChangeText={setName}
            leftIcon={<Ionicons name="person-outline" size={18} color={colors.textMuted} />}
          />
          <Input
            label="Email"
            testID="signup-email-input"
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            leftIcon={<Ionicons name="mail-outline" size={18} color={colors.textMuted} />}
          />
          <Input
            label="Password"
            testID="signup-password-input"
            placeholder="At least 6 characters"
            secureTextEntry={!show}
            value={password}
            onChangeText={setPassword}
            leftIcon={<Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />}
            rightIcon={
              <TouchableOpacity onPress={() => setShow(!show)}>
                <Ionicons name={show ? "eye-off-outline" : "eye-outline"} size={18} color={colors.textMuted} />
              </TouchableOpacity>
            }
          />
          {error ? (
            <Text testID="signup-error" style={[typography.bodySm, { color: colors.danger, marginBottom: spacing.md }]}>{error}</Text>
          ) : null}
          <PrimaryButton testID="signup-submit-btn" title="Create Account" onPress={submit} loading={loading} />

          <View style={styles.bottomRow}>
            <Text style={[typography.body, { color: colors.textMuted }]}>Already have an account? </Text>
            <TouchableOpacity testID="go-login-btn" onPress={() => router.replace("/auth/login")}>
              <Text style={[typography.body, { color: colors.primary, fontWeight: "700" }]}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.lg, paddingTop: spacing.md },
  back: { width: 44, height: 44, alignItems: "flex-start", justifyContent: "center" },
  bottomRow: { flexDirection: "row", justifyContent: "center", marginTop: spacing.xl },
});
