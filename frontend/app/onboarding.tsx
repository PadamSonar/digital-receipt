import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Image,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/context/ThemeContext";
import { storage } from "@/src/utils/storage";

const { width } = Dimensions.get("window");

const SLIDES = [
  {
    icon: "scan-outline",
    title: "Scan receipts instantly",
    body: "Snap a photo of any receipt and we'll capture the details for you.",
  },
  {
    icon: "wallet-outline",
    title: "Track daily & monthly expenses",
    body: "See where your money is going with clean, beautiful summaries.",
  },
  {
    icon: "search-outline",
    title: "Find any receipt anytime",
    body: "Search, filter and export. Never lose a receipt again.",
  },
];

export default function Onboarding() {
  const { theme } = useTheme();
  const router = useRouter();
  const [page, setPage] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const p = Math.round(x / width);
    if (p !== page) setPage(p);
  };

  const next = async () => {
    if (page < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({ x: (page + 1) * width, animated: true });
      setPage(page + 1);
    } else {
      await storage.setItem("dr_onboarded", true);
      router.replace("/(auth)/signup");
    }
  };

  const skip = async () => {
    await storage.setItem("dr_onboarded", true);
    router.replace("/(auth)/login");
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]} testID="onboarding-screen">
      <View style={styles.topBar}>
        <View style={[styles.logoBadge, { backgroundColor: theme.primary }]}>
          <Ionicons name="receipt-outline" size={18} color={theme.primaryForeground} />
        </View>
        <TouchableOpacity onPress={skip} testID="onboarding-skip-btn">
          <Text style={{ color: theme.textSubtle, fontWeight: "600" }}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Digital Receipt</Text>
        <Text style={[styles.subtitle, { color: theme.primary }]}>Smart Expense Tracking</Text>
        <Text style={[styles.message, { color: theme.textSubtle }]}>
          Capture, organize, and track your receipts in one place.
        </Text>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={{ flexGrow: 0 }}
      >
        {SLIDES.map((s, i) => (
          <View key={i} style={[styles.slide, { width }]}>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={[styles.iconCircle, { backgroundColor: theme.muted }]}>
                <Ionicons name={s.icon as any} size={42} color={theme.primary} />
              </View>
              <Text style={[styles.cardTitle, { color: theme.text }]}>{s.title}</Text>
              <Text style={[styles.cardBody, { color: theme.textSubtle }]}>{s.body}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor: i === page ? theme.primary : theme.border,
                width: i === page ? 24 : 8,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.bottom}>
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
          onPress={next}
          testID="onboarding-next-btn"
          activeOpacity={0.9}
        >
          <Text style={[styles.primaryBtnText, { color: theme.primaryForeground }]}>
            {page === SLIDES.length - 1 ? "Get Started" : "Continue"}
          </Text>
          <Ionicons name="arrow-forward" size={18} color={theme.primaryForeground} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.replace("/(auth)/login")} testID="onboarding-login-link">
          <Text style={{ color: theme.textSubtle, textAlign: "center", marginTop: 14 }}>
            Already have an account? <Text style={{ color: theme.primary, fontWeight: "700" }}>Log in</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  header: { paddingHorizontal: 24, marginTop: 8, marginBottom: 16 },
  title: { fontSize: 32, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { fontSize: 16, fontWeight: "600", marginTop: 4 },
  message: { fontSize: 14, marginTop: 10, lineHeight: 20 },
  slide: { paddingHorizontal: 24, paddingVertical: 16, alignItems: "stretch" },
  card: {
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    minHeight: 260,
    justifyContent: "center",
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  cardTitle: { fontSize: 20, fontWeight: "700", textAlign: "center" },
  cardBody: { fontSize: 14, textAlign: "center", marginTop: 10, lineHeight: 22 },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 18,
    gap: 6,
  },
  dot: { height: 8, borderRadius: 4 },
  bottom: { paddingHorizontal: 24, paddingTop: 18, paddingBottom: 8, marginTop: "auto" },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
  },
  primaryBtnText: { fontSize: 16, fontWeight: "700" },
});
