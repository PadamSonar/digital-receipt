import React, { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "@/src/context/AuthContext";
import { useTheme } from "@/src/context/ThemeContext";
import { storage } from "@/src/utils/storage";
import { useState } from "react";

export default function Index() {
  const { user, loading } = useAuth();
  const { theme } = useTheme();
  const [seenOnboarding, setSeenOnboarding] = useState<boolean | null>(null);

  useEffect(() => {
    (async () => {
      const v = await storage.getItem("dr_onboarded", false);
      setSeenOnboarding(!!v);
    })();
  }, []);

  if (loading || seenOnboarding === null) {
    return (
      <View testID="splash-loader" style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }
  if (!seenOnboarding) return <Redirect href="/onboarding" />;
  if (!user) return <Redirect href="/(auth)/login" />;
  return <Redirect href="/(tabs)/dashboard" />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
