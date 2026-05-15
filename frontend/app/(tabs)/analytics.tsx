import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { LineChart, BarChart } from "react-native-chart-kit";

import { useTheme } from "@/src/context/ThemeContext";
import { useAuth } from "@/src/context/AuthContext";
import { api, DailyPoint, MonthlyPoint, Summary } from "@/src/lib/api";
import { formatAmount, monthLabel } from "@/src/lib/format";
import { CATEGORY_COLORS, sharedShadow } from "@/src/lib/theme";

const { width } = Dimensions.get("window");

export default function Analytics() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [daily, setDaily] = useState<DailyPoint[]>([]);
  const [monthly, setMonthly] = useState<MonthlyPoint[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [d, m, s] = await Promise.all([api.daily(7), api.monthly(6), api.summary()]);
      setDaily(d);
      setMonthly(m);
      setSummary(s);
    } catch {}
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const currency = user?.currency || "INR";

  const chartConfig = {
    backgroundGradientFrom: theme.surface,
    backgroundGradientTo: theme.surface,
    decimalPlaces: 0,
    color: () => theme.primary,
    labelColor: () => theme.textSubtle,
    propsForDots: { r: "4", strokeWidth: "2", stroke: theme.primary },
    propsForBackgroundLines: { stroke: theme.border, strokeDasharray: "0" },
    fillShadowGradient: theme.primary,
    fillShadowGradientOpacity: 0.15,
    barPercentage: 0.5,
  };

  const dailyData = {
    labels: daily.map((d) => d.date.slice(5)),
    datasets: [{ data: daily.map((d) => d.amount || 0) }],
  };

  const monthlyData = {
    labels: monthly.map((m) => monthLabel(m.month).split(" ")[0]),
    datasets: [{ data: monthly.map((m) => m.amount || 0) }],
  };

  const byCat = (summary?.byCategory || []).slice().sort((a, b) => b.amount - a.amount);
  const totalCat = byCat.reduce((s, c) => s + c.amount, 0) || 1;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]} edges={["top"]} testID="analytics-screen">
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: theme.text }]}>Analytics</Text>
        </View>

        {/* Headline cards */}
        <View style={styles.cards2}>
          <StatCard
            theme={theme}
            label="Total today"
            value={formatAmount(summary?.todayTotal || 0, currency)}
            icon="today-outline"
          />
          <StatCard
            theme={theme}
            label="This month"
            value={formatAmount(summary?.monthTotal || 0, currency)}
            icon="calendar-outline"
            highlight
          />
        </View>

        {/* Daily trend */}
        <Section title="Daily trend" sub="Last 7 days" theme={theme}>
          {daily.some((d) => d.amount > 0) ? (
            <LineChart
              data={dailyData}
              width={width - 32 - 24}
              height={200}
              chartConfig={chartConfig}
              bezier
              withInnerLines
              fromZero
              yAxisLabel=""
              yAxisSuffix=""
              style={{ marginLeft: -10 }}
            />
          ) : (
            <EmptyMsg theme={theme}>No spending in the last 7 days</EmptyMsg>
          )}
        </Section>

        {/* Monthly comparison */}
        <Section title="Monthly comparison" sub="Last 6 months" theme={theme}>
          {monthly.some((m) => m.amount > 0) ? (
            <BarChart
              data={monthlyData}
              width={width - 32 - 24}
              height={200}
              chartConfig={chartConfig}
              fromZero
              showBarTops={false}
              yAxisLabel=""
              yAxisSuffix=""
              style={{ marginLeft: -10 }}
            />
          ) : (
            <EmptyMsg theme={theme}>No monthly data yet</EmptyMsg>
          )}
        </Section>

        {/* Category breakdown bars */}
        <Section title="Category-wise spending" sub="This month" theme={theme}>
          {byCat.length === 0 ? (
            <EmptyMsg theme={theme}>No data yet</EmptyMsg>
          ) : (
            <View style={{ gap: 12 }}>
              {byCat.map((c) => {
                const pct = (c.amount / totalCat) * 100;
                return (
                  <View key={c.category} testID={`analytics-cat-${c.category}`}>
                    <View style={styles.catRowTop}>
                      <View style={styles.catLeft}>
                        <View style={[styles.catDot, { backgroundColor: CATEGORY_COLORS[c.category] || theme.primary }]} />
                        <Text style={{ color: theme.text, fontWeight: "600" }}>{c.category}</Text>
                      </View>
                      <Text style={{ color: theme.text, fontWeight: "700" }}>{formatAmount(c.amount, currency)}</Text>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: theme.muted }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${Math.max(4, Math.min(100, pct))}%`,
                            backgroundColor: CATEGORY_COLORS[c.category] || theme.primary,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </Section>

        {/* Highest category */}
        <View style={[styles.highestCard, { backgroundColor: theme.primary }, sharedShadow.medium]}>
          <Ionicons name="trophy-outline" size={28} color={theme.primaryForeground} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.primaryForeground, opacity: 0.85, fontSize: 12 }}>
              Highest spending category
            </Text>
            <Text style={{ color: theme.primaryForeground, fontSize: 20, fontWeight: "800", marginTop: 2 }}>
              {summary?.topCategory || "—"}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({
  theme,
  label,
  value,
  icon,
  highlight,
}: {
  theme: any;
  label: string;
  value: string;
  icon: any;
  highlight?: boolean;
}) {
  return (
    <View
      style={[
        styles.statCard,
        {
          backgroundColor: highlight ? theme.primary : theme.surface,
          borderColor: highlight ? theme.primary : theme.border,
        },
        sharedShadow.soft,
      ]}
    >
      <View
        style={[
          styles.statIcon,
          { backgroundColor: highlight ? theme.primaryForeground + "22" : theme.muted },
        ]}
      >
        <Ionicons name={icon} size={18} color={highlight ? theme.primaryForeground : theme.primary} />
      </View>
      <Text style={{ color: highlight ? theme.primaryForeground : theme.textSubtle, fontSize: 12, marginTop: 8 }}>
        {label}
      </Text>
      <Text
        style={{
          color: highlight ? theme.primaryForeground : theme.text,
          fontSize: 19,
          fontWeight: "800",
          marginTop: 2,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

function Section({
  title,
  sub,
  children,
  theme,
}: {
  title: string;
  sub?: string;
  children: React.ReactNode;
  theme: any;
}) {
  return (
    <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.border }, sharedShadow.soft]}>
      <View style={styles.sectionHeader}>
        <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700" }}>{title}</Text>
        {sub ? <Text style={{ color: theme.textSubtle, fontSize: 12 }}>{sub}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function EmptyMsg({ children, theme }: { children: React.ReactNode; theme: any }) {
  return (
    <Text style={{ color: theme.textSubtle, textAlign: "center", padding: 24, fontSize: 13 }}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 140, gap: 14 },
  headerRow: { paddingTop: 4, paddingHorizontal: 4 },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  cards2: { flexDirection: "row", gap: 12 },
  statCard: { flex: 1, borderRadius: 18, padding: 14, borderWidth: 1 },
  statIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  section: { borderRadius: 20, padding: 16, borderWidth: 1 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  catRowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  catLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  catDot: { width: 10, height: 10, borderRadius: 5 },
  barTrack: { height: 8, borderRadius: 6, overflow: "hidden", marginTop: 6 },
  barFill: { height: 8, borderRadius: 6 },
  highestCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 20,
    padding: 18,
  },
});
