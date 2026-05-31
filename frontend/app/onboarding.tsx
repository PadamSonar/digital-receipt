import React, { useState } from "react";
import { View, Text, StyleSheet, Image, Dimensions, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTheme } from "@/src/contexts/ThemeContext";
import { useAuth } from "@/src/contexts/AuthContext";
import PrimaryButton from "@/src/components/PrimaryButton";
import { typography, spacing } from "@/src/theme";

const { width } = Dimensions.get("window");

const SLIDES = [
  {
    title: "Track every rupee",
    subtitle: "Effortlessly log your income and expenses in seconds.",
    image: "https://static.prod-images.emergentagent.com/jobs/7d5f69a6-761b-4fc9-9b1c-cf45d1ebea39/images/eeb6c7ea1cf38cdcf028d2b4af8e201f44b4c40553a4e91f3ca98cd2bf07f57b.png",
  },
  {
    title: "Understand your spending",
    subtitle: "Beautiful charts show exactly where your money is going.",
    image: "https://static.prod-images.emergentagent.com/jobs/7d5f69a6-761b-4fc9-9b1c-cf45d1ebea39/images/c69eb78fa93f50e7ad402542890e3eaad95ec9c578b2683ce587d346cc4f7ce2.png",
  },
  {
    title: "Reach your goals faster",
    subtitle: "Set budgets, save smart, and stay on top of every bill.",
    image: "https://static.prod-images.emergentagent.com/jobs/7d5f69a6-761b-4fc9-9b1c-cf45d1ebea39/images/74250fd76eea4af05f761377f9deb6e9cf7cc37f3afec2cb8f5b1c45d0676892.png",
  },
];

export default function Onboarding() {
  const { colors } = useTheme();
  const router = useRouter();
  const { markOnboarded } = useAuth();
  const [idx, setIdx] = useState(0);

  const next = async () => {
    if (idx < SLIDES.length - 1) {
      setIdx(idx + 1);
    } else {
      await markOnboarded();
      router.replace("/auth/login");
    }
  };

  const slide = SLIDES[idx];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>
      <View style={styles.skipRow}>
        <TouchableOpacity
          testID="onboarding-skip-btn"
          onPress={async () => {
            await markOnboarded();
            router.replace("/auth/login");
          }}
        >
          <Text style={[typography.body, { color: colors.textMuted }]}>Skip</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.imageWrap}>
        <Image source={{ uri: slide.image }} style={styles.image} resizeMode="contain" />
      </View>
      <View style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: i === idx ? colors.primary : colors.surfaceAlt,
                  width: i === idx ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>
        <Text style={[typography.h1, { color: colors.textMain, textAlign: "center", marginTop: spacing.lg }]}>{slide.title}</Text>
        <Text style={[typography.bodyLg, { color: colors.textMuted, textAlign: "center", marginTop: spacing.sm, marginBottom: spacing.xl }]}>
          {slide.subtitle}
        </Text>
        <PrimaryButton
          testID="onboarding-next-btn"
          title={idx === SLIDES.length - 1 ? "Get Started" : "Continue"}
          onPress={next}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: spacing.lg },
  skipRow: { alignItems: "flex-end", paddingVertical: spacing.sm },
  imageWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  image: { width: width * 0.85, height: width * 0.85 },
  bottom: { paddingBottom: spacing.lg },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { height: 8, borderRadius: 4 },
});
