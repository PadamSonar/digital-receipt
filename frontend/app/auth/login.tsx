import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, Linking as RNLinking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { useTheme } from "@/src/contexts/ThemeContext";
import { useAuth } from "@/src/contexts/AuthContext";
import Input from "@/src/components/Input";
import PrimaryButton from "@/src/components/PrimaryButton";
import { spacing, typography, radii } from "@/src/theme";

const BACKEND = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function Login() {
  const { colors } = useTheme();
  const router = useRouter();
  const { loginEmail, loginAsGoogleUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setLoading(true);
    const res = await loginEmail(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || "Login failed");
    } else {
      router.replace("/(tabs)");
    }
  };

  const handleGoogle = async () => {
    if (Platform.OS === "web") {
      Alert.alert("Open in mobile", "Google sign-in is available on mobile. Please use email sign-in on web.");
      return;
    }
    setGoogleLoading(true);
    try {
      const redirectUrl = Linking.createURL("auth");
      const authUrl = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
      if (result.type !== "success" || !result.url) {
        setGoogleLoading(false);
        return;
      }
      const url = result.url;
      const hashIdx = url.indexOf("#");
      const queryIdx = url.indexOf("?");
      let sessionId: string | null = null;
      if (hashIdx >= 0) {
        const params = new URLSearchParams(url.substring(hashIdx + 1));
        sessionId = params.get("session_id");
      }
      if (!sessionId && queryIdx >= 0) {
        const params = new URLSearchParams(url.substring(queryIdx + 1));
        sessionId = params.get("session_id");
      }
      if (!sessionId) {
        setError("No session returned from Google");
        setGoogleLoading(false);
        return;
      }
      const resp = await fetch(`${BACKEND}/api/auth/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId }),
      });
      if (!resp.ok) {
        setError("Google sign-in failed");
        setGoogleLoading(false);
        return;
      }
      const data = await resp.json();
      await loginAsGoogleUser(
        {
          userId: data.user.user_id,
          name: data.user.name || data.user.email.split("@")[0],
          email: data.user.email,
          picture: data.user.picture,
          provider: "google",
        },
        data.session_token,
      );
      router.replace("/(tabs)");
    } catch (e: any) {
      setError(e?.message || "Google sign-in failed");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={[styles.logoBox, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="wallet-outline" size={28} color={colors.primary} />
          </View>
          <Text style={[typography.h1, { color: colors.textMain, marginTop: spacing.lg }]}>Welcome back</Text>
          <Text style={[typography.bodyLg, { color: colors.textMuted, marginTop: 4, marginBottom: spacing.xl }]}>
            Sign in to continue managing your money
          </Text>

          <Input
            label="Email"
            testID="login-email-input"
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            leftIcon={<Ionicons name="mail-outline" size={18} color={colors.textMuted} />}
          />
          <Input
            label="Password"
            testID="login-password-input"
            placeholder="••••••••"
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
            <Text testID="login-error" style={[typography.bodySm, { color: colors.danger, marginBottom: spacing.md }]}>{error}</Text>
          ) : null}

          <TouchableOpacity style={{ alignSelf: "flex-end", marginBottom: spacing.md }} onPress={() => router.push("/auth/forgot")}>
            <Text style={[typography.bodySm, { color: colors.primary, fontWeight: "600" }]}>Forgot password?</Text>
          </TouchableOpacity>

          <PrimaryButton testID="login-submit-btn" title="Sign In" onPress={submit} loading={loading} />

          <View style={styles.divider}>
            <View style={[styles.line, { backgroundColor: colors.border }]} />
            <Text style={[typography.bodySm, { color: colors.textMuted, marginHorizontal: 12 }]}>OR</Text>
            <View style={[styles.line, { backgroundColor: colors.border }]} />
          </View>

          <TouchableOpacity
            testID="login-google-btn"
            onPress={handleGoogle}
            disabled={googleLoading}
            style={[styles.googleBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name="logo-google" size={20} color={colors.textMain} />
            <Text style={[typography.body, { color: colors.textMain, fontWeight: "600" }]}>
              {googleLoading ? "Signing in..." : "Continue with Google"}
            </Text>
          </TouchableOpacity>

          <View style={styles.bottomRow}>
            <Text style={[typography.body, { color: colors.textMuted }]}>New here? </Text>
            <TouchableOpacity testID="go-signup-btn" onPress={() => router.push("/auth/signup")}>
              <Text style={[typography.body, { color: colors.primary, fontWeight: "700" }]}>Create account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.lg, paddingTop: spacing.xl },
  logoBox: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: spacing.lg },
  line: { flex: 1, height: 1 },
  googleBtn: {
    height: 52,
    borderRadius: radii.button,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  bottomRow: { flexDirection: "row", justifyContent: "center", marginTop: spacing.xl },
});
