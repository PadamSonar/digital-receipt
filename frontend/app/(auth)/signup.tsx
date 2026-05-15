import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, Link } from "expo-router";
import { useTheme } from "@/src/context/ThemeContext";
import { useAuth } from "@/src/context/AuthContext";

export default function Signup() {
  const { theme } = useTheme();
  const { signup } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    if (!fullName.trim() || !email.trim() || !password) {
      setErr("Please fill all fields");
      return;
    }
    if (password.length < 6) {
      setErr("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      await signup(fullName.trim(), email.trim(), password);
      router.replace("/(tabs)/dashboard");
    } catch (e: any) {
      setErr(e?.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]} testID="signup-screen">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={[styles.logoBadge, { backgroundColor: theme.primary }]}>
              <Ionicons name="receipt-outline" size={22} color={theme.primaryForeground} />
            </View>
            <Text style={[styles.title, { color: theme.text }]}>Create your account</Text>
            <Text style={[styles.subtitle, { color: theme.textSubtle }]}>
              Start organising receipts in seconds
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={[styles.label, { color: theme.text }]}>Full name</Text>
            <View style={[styles.inputWrap, { backgroundColor: theme.input, borderColor: theme.border }]}>
              <Ionicons name="person-outline" size={18} color={theme.textSubtle} />
              <TextInput
                testID="signup-name-input"
                value={fullName}
                onChangeText={setFullName}
                placeholder="Jane Doe"
                placeholderTextColor={theme.textSubtle}
                style={[styles.input, { color: theme.text }]}
                autoCapitalize="words"
              />
            </View>

            <Text style={[styles.label, { color: theme.text, marginTop: 14 }]}>Email</Text>
            <View style={[styles.inputWrap, { backgroundColor: theme.input, borderColor: theme.border }]}>
              <Ionicons name="mail-outline" size={18} color={theme.textSubtle} />
              <TextInput
                testID="signup-email-input"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={theme.textSubtle}
                style={[styles.input, { color: theme.text }]}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
              />
            </View>

            <Text style={[styles.label, { color: theme.text, marginTop: 14 }]}>Password</Text>
            <View style={[styles.inputWrap, { backgroundColor: theme.input, borderColor: theme.border }]}>
              <Ionicons name="lock-closed-outline" size={18} color={theme.textSubtle} />
              <TextInput
                testID="signup-password-input"
                value={password}
                onChangeText={setPassword}
                placeholder="Min. 6 characters"
                placeholderTextColor={theme.textSubtle}
                style={[styles.input, { color: theme.text }]}
                secureTextEntry={!showPwd}
              />
              <TouchableOpacity onPress={() => setShowPwd((s) => !s)} testID="signup-toggle-pwd">
                <Ionicons
                  name={showPwd ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color={theme.textSubtle}
                />
              </TouchableOpacity>
            </View>

            {err ? (
              <Text testID="signup-error" style={{ color: theme.destructive, marginTop: 12 }}>
                {err}
              </Text>
            ) : null}

            <TouchableOpacity
              testID="signup-submit-btn"
              style={[styles.primaryBtn, { backgroundColor: theme.primary, opacity: loading ? 0.7 : 1 }]}
              onPress={submit}
              disabled={loading}
              activeOpacity={0.9}
            >
              {loading ? (
                <ActivityIndicator color={theme.primaryForeground} />
              ) : (
                <Text style={[styles.primaryBtnText, { color: theme.primaryForeground }]}>Create account</Text>
              )}
            </TouchableOpacity>

            <View style={styles.linkRow}>
              <Text style={{ color: theme.textSubtle }}>Already have an account? </Text>
              <Link href="/(auth)/login" asChild>
                <TouchableOpacity testID="signup-to-login-link">
                  <Text style={{ color: theme.primary, fontWeight: "700" }}>Log in</Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: 24, paddingBottom: 60, flexGrow: 1 },
  header: { marginTop: 12, marginBottom: 28 },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { fontSize: 15, marginTop: 6 },
  form: { gap: 0 },
  label: { fontSize: 13, fontWeight: "600", marginBottom: 8 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    gap: 10,
    height: 52,
  },
  input: { flex: 1, fontSize: 15 },
  primaryBtn: {
    marginTop: 24,
    height: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { fontSize: 16, fontWeight: "700" },
  linkRow: { flexDirection: "row", justifyContent: "center", marginTop: 20 },
});
