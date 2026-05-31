import React, { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/src/contexts/AuthContext";
import { useTheme } from "@/src/contexts/ThemeContext";

export default function Index() {
  const router = useRouter();
  const { user, loading, hasOnboarded } = useAuth();
  const { colors } = useTheme();

  useEffect(() => {
    if (loading) return;
    if (!hasOnboarded) {
      router.replace("/onboarding");
    } else if (!user) {
      router.replace("/auth/login");
    } else {
      router.replace("/(tabs)");
    }
  }, [loading, user, hasOnboarded]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}
