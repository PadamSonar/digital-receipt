import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { BarChart } from "react-native-chart-kit";
import Svg, { Circle, G, Text as SvgText } from "react-native-svg";

import { useTheme } from "@/src/context/ThemeContext";
import { useAuth } from "@/src/context/AuthContext";
import { api, Receipt, Summary, MonthlyPoint } from "@/src/lib/api";
import { formatAmount, formatDateShort, monthLabel } from "@/src/lib/format";
import { CATEGORY_COLORS, CATEGORY_ICONS, sharedShadow } from "@/src/lib/theme";

const { width } = Dimensions.get("window");

export default function Dashboard() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();

  const [summary, setSummary] = useState<Summary | null>(null);
  const [monthly, setMonthly] = useState<MonthlyPoint[]>([]);
  const [recent, setRecent] = useState<Receipt[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, m, r] = await Promise.all([api.summary(), api.monthly(6), api.listReceipts()]);
      setSummary(s);
      setMonthly(m);
      setRecent(r.slice(0, 5));
    } catch (e) {
      // ignore - user may not be authed yet
    }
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
  const monthTotal = summary?.monthTotal ?? 0;
  const todayTotal = summary?.todayTotal ?? 0;
  const count = summary?.count ?? 0;
  const topCat = summary?.topCategory ?? "—";

  const chartConfig = {
    backgroundGradientFrom: theme.surface,
    backgroundGradientTo: theme.surface,
    decimalPlaces: 0,
    color: (opacity = 1) => theme.primary,
    labelColor: () => theme.textSubtle,
    propsForBackgroundLines: { stroke: theme.border, strokeDasharray: "0" },
    barPercentage: 0.5,
    fillShadowGradient: theme.primary,
    fillShadowGradientOpacity: 1,
  };

  const barData = {
    labels: monthly.map((m) => monthLabel(m.month).split(" ")[0]),
    datasets: [{ data: monthly.map((m) => m.amount || 0) }],
  };

  const byCat = (summary?.byCategory || []).slice().sort((a, b) => b.amount - a.amount);
  const totalCatSum = byCat.reduce((s, c) => s + c.amount, 0) || 1;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]} edges={["top"]} testID="dashboard-screen">
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.greet, { color: theme.textSubtle }]}>Welcome back</Text>
            <Text style={[styles.userName, { color: theme.text }]} numberOfLines={1}>
              {user?.fullName || "there"} 👋
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/settings")}
            style={[styles.avatar, { backgroundColor: theme.muted, borderColor: theme.border }]}
            testID="dashboard-profile-btn"
          >
            <Ionicons name="person-outline" size={20} color={theme.text} />
          </TouchableOpacity>
        </View>

        {/* Hero card - This month total */}
        <View style={[styles.hero, { backgroundColor: theme.primary }, sharedShadow.medium]}>
          <Text style={[styles.heroLabel, { color: theme.primaryForeground, opacity: 0.85 }]}>
            Total expenses this month
          </Text>
          <Text style={[styles.heroAmount, { color: theme.primaryForeground }]} testID="hero-month-total">
            {formatAmount(monthTotal, currency)}
          </Text>
          <View style={styles.heroFooter}>
            <View style={styles.heroStat}>
              <Ionicons name="receipt-outline" size={16} color={theme.primaryForeground} />
              <Text style={[styles.heroStatText, { color: theme.primaryForeground }]}>
                {count} receipt{count === 1 ? "" : "s"}
              </Text>
            </View>
            <View style={styles.heroStat}>
              <Ionicons name="trending-up-outline" size={16} color={theme.primaryForeground} />
              <Text style={[styles.heroStatText, { color: theme.primaryForeground }]}>{topCat}</Text>
            </View>
          </View>
        </View>

        {/* Two-up cards */}
        <View style={styles.row2}>
          <View style={[styles.smallCard, { backgroundColor: theme.surface, borderColor: theme.border }, sharedShadow.soft]} testID="card-today">
            <View style={[styles.smallIcon, { backgroundColor: theme.muted }]}>
              <Ionicons name="today-outline" size={18} color={theme.primary} />
            </View>
            <Text style={[styles.smallLabel, { color: theme.textSubtle }]}>Today&apos;s expense</Text>
            <Text style={[styles.smallAmount, { color: theme.text }]}>{formatAmount(todayTotal, currency)}</Text>
          </View>
          <View style={[styles.smallCard, { backgroundColor: theme.surface, borderColor: theme.border }, sharedShadow.soft]} testID="card-top-category">
            <View style={[styles.smallIcon, { backgroundColor: theme.muted }]}>
              <Ionicons name={(CATEGORY_ICONS[topCat] || "pricetag-outline") as any} size={18} color={CATEGORY_COLORS[topCat] || theme.accent} />
            </View>
            <Text style={[styles.smallLabel, { color: theme.textSubtle }]}>Highest category</Text>
            <Text style={[styles.smallAmount, { color: theme.text }]} numberOfLines={1}>
              {topCat}
            </Text>
          </View>
        </View>

        {/* Monthly chart */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, sharedShadow.soft]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Monthly spending</Text>
            <Text style={[styles.cardSub, { color: theme.textSubtle }]}>Last 6 months</Text>
          </View>
          {monthly.some((m) => m.amount > 0) ? (
            <BarChart
              data={barData}
              width={width - 32 - 24}
              height={180}
              chartConfig={chartConfig}
              withInnerLines
              fromZero
              showBarTops={false}
              yAxisLabel=""
              yAxisSuffix=""
              style={{ marginLeft: -10, marginTop: 6 }}
            />
          ) : (
            <Text style={[styles.emptyChartText, { color: theme.textSubtle }]}>No data yet</Text>
          )}
        </View>

        {/* Category breakdown */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, sharedShadow.soft]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Category breakdown</Text>
            <Text style={[styles.cardSub, { color: theme.textSubtle }]}>This month</Text>
          </View>
          {byCat.length === 0 ? (
            <Text style={[styles.emptyChartText, { color: theme.textSubtle }]}>No data yet</Text>
          ) : (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
              <DonutChart data={byCat} size={120} total={totalCatSum} surface={theme.surface} text={theme.text} />
              <View style={{ flex: 1, gap: 8 }}>
                {byCat.slice(0, 5).map((c) => (
                  <View key={c.category} style={styles.legendRow}>
                    <View style={[styles.legendDot, { backgroundColor: CATEGORY_COLORS[c.category] || theme.accent }]} />
                    <Text style={[styles.legendCat, { color: theme.text }]} numberOfLines={1}>
                      {c.category}
                    </Text>
                    <Text style={[styles.legendAmt, { color: theme.textSubtle }]}>
                      {Math.round((c.amount / totalCatSum) * 100)}%
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Recent receipts */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent receipts</Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)/receipts")} testID="dashboard-see-all">
            <Text style={{ color: theme.primary, fontWeight: "700", fontSize: 13 }}>See all</Text>
          </TouchableOpacity>
        </View>

        {recent.length === 0 ? (
          <View style={[styles.empty, { backgroundColor: theme.surface, borderColor: theme.border }]} testID="dashboard-empty">
            <View style={[styles.emptyIcon, { backgroundColor: theme.muted }]}>
              <Ionicons name="receipt-outline" size={28} color={theme.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No receipts added yet</Text>
            <Text style={[styles.emptyBody, { color: theme.textSubtle }]}>Start by scanning your first receipt.</Text>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/add")}
              style={[styles.emptyBtn, { backgroundColor: theme.primary }]}
              testID="dashboard-add-btn"
            >
              <Ionicons name="add" size={18} color={theme.primaryForeground} />
              <Text style={{ color: theme.primaryForeground, fontWeight: "700" }}>Add Receipt</Text>
            </TouchableOpacity>
          </View>
        ) : (
          recent.map((r) => (
            <TouchableOpacity
              key={r.id}
              testID={`dashboard-receipt-${r.id}`}
              style={[styles.receiptRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={() => router.push(`/receipt/${r.id}`)}
              activeOpacity={0.85}
            >
              {r.receiptImage ? (
                <Image source={{ uri: r.receiptImage }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, { backgroundColor: theme.muted, alignItems: "center", justifyContent: "center" }]}>
                  <Ionicons name={(CATEGORY_ICONS[r.category] || "receipt-outline") as any} size={22} color={CATEGORY_COLORS[r.category] || theme.primary} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={[styles.shopName, { color: theme.text }]} numberOfLines={1}>{r.shopName || "Untitled"}</Text>
                <Text style={[styles.metaText, { color: theme.textSubtle }]} numberOfLines={1}>
                  {formatDateShort(r.receiptDate)} • {r.category}
                </Text>
              </View>
              <Text style={[styles.rowAmount, { color: theme.text }]}>{formatAmount(r.amount, currency)}</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function DonutChart({
  data,
  size,
  total,
  surface,
  text,
}: {
  data: { category: string; amount: number }[];
  size: number;
  total: number;
  surface: string;
  text: string;
}) {
  const stroke = 18;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const C = 2 * Math.PI * r;
  let offset = 0;
  return (
    <Svg width={size} height={size}>
      <G rotation={-90} originX={cx} originY={cy}>
        <Circle cx={cx} cy={cy} r={r} stroke="#EAEAE2" strokeWidth={stroke} fill="none" opacity={0.4} />
        {data.map((d) => {
          const len = (d.amount / total) * C;
          const dasharray = `${len} ${C - len}`;
          const el = (
            <Circle
              key={d.category}
              cx={cx}
              cy={cy}
              r={r}
              stroke={CATEGORY_COLORS[d.category] || "#84A98C"}
              strokeWidth={stroke}
              strokeDasharray={dasharray}
              strokeDashoffset={-offset}
              fill="none"
              strokeLinecap="butt"
            />
          );
          offset += len;
          return el;
        })}
      </G>
      <SvgText x={cx} y={cy + 5} textAnchor="middle" fontSize={14} fontWeight="700" fill={text}>
        {data.length}
      </SvgText>
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 120, gap: 14 },
  headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  greet: { fontSize: 13 },
  userName: { fontSize: 22, fontWeight: "800", marginTop: 2 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  hero: {
    borderRadius: 22,
    padding: 22,
    marginTop: 6,
  },
  heroLabel: { fontSize: 13, fontWeight: "600" },
  heroAmount: { fontSize: 34, fontWeight: "800", marginTop: 6, letterSpacing: -0.5 },
  heroFooter: { flexDirection: "row", marginTop: 14, gap: 18 },
  heroStat: { flexDirection: "row", alignItems: "center", gap: 6 },
  heroStatText: { fontSize: 13, fontWeight: "600" },
  row2: { flexDirection: "row", gap: 12 },
  smallCard: {
    flex: 1,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    gap: 8,
  },
  smallIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  smallLabel: { fontSize: 12 },
  smallAmount: { fontSize: 18, fontWeight: "700" },
  card: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  cardTitle: { fontSize: 15, fontWeight: "700" },
  cardSub: { fontSize: 12 },
  emptyChartText: { textAlign: "center", paddingVertical: 30, fontSize: 13 },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendCat: { flex: 1, fontSize: 13, fontWeight: "600" },
  legendAmt: { fontSize: 12, fontWeight: "600" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: "700" },
  empty: {
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    alignItems: "center",
  },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  emptyTitle: { fontSize: 15, fontWeight: "700" },
  emptyBody: { fontSize: 13, marginTop: 4, textAlign: "center" },
  emptyBtn: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  receiptRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  thumb: { width: 48, height: 48, borderRadius: 12 },
  shopName: { fontSize: 14, fontWeight: "700" },
  metaText: { fontSize: 12, marginTop: 2 },
  rowAmount: { fontSize: 15, fontWeight: "700" },
});
