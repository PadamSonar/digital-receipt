import React, { useMemo } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/contexts/ThemeContext";
import { useAuth } from "@/src/contexts/AuthContext";
import { useData } from "@/src/contexts/DataContext";
import { categoryMeta } from "@/src/constants/categories";
import { formatCurrency, dateLabel, isSameMonth, isSameDay } from "@/src/utils/format";
import { spacing, typography, radii } from "@/src/theme";
import Card from "@/src/components/Card";
import ProgressBar from "@/src/components/ProgressBar";

export default function Dashboard() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { transactions, budgets, settings, bills } = useData();
  const router = useRouter();

  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  const stats = useMemo(() => {
    let income = 0,
      expense = 0,
      today = 0,
      totalIn = 0,
      totalOut = 0;
    const catMap = new Map<string, number>();
    for (const t of transactions) {
      if (t.type === "income") totalIn += t.amount;
      else totalOut += t.amount;
      if (isSameMonth(t.date, y, m)) {
        if (t.type === "income") income += t.amount;
        else {
          expense += t.amount;
          catMap.set(t.category, (catMap.get(t.category) || 0) + t.amount);
        }
      }
      if (t.type === "expense" && isSameDay(t.date, now)) today += t.amount;
    }
    const balance = totalIn - totalOut;
    const cats = Array.from(catMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    return { income, expense, today, balance, cats };
  }, [transactions, y, m]);

  const budget = budgets.find((b) => b.year === y && b.month === m);
  const totalBudget = budget?.totalBudget || 0;
  const budgetProgress = totalBudget ? stats.expense / totalBudget : 0;
  const remaining = totalBudget ? totalBudget - stats.expense : 0;

  const upcomingBills = bills.filter((b) => !b.isPaid).slice(0, 2);

  const sym = settings.currencySymbol;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={[typography.bodySm, { color: colors.textMuted }]}>Welcome back</Text>
            <Text testID="dashboard-username" style={[typography.h2, { color: colors.textMain }]}>{user?.name || "Friend"} 👋</Text>
          </View>
          <TouchableOpacity onPress={() => router.push("/(tabs)/settings")} style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
            {user?.picture ? (
              <Image source={{ uri: user.picture }} style={{ width: 44, height: 44, borderRadius: 22 }} />
            ) : (
              <Text style={[typography.h3, { color: colors.primary }]}>{(user?.name || "U").charAt(0).toUpperCase()}</Text>
            )}
          </TouchableOpacity>
        </View>

        <View testID="balance-card" style={[styles.heroCard, { backgroundColor: colors.primary }]}>
          <Text style={[typography.bodySm, { color: "rgba(255,255,255,0.7)" }]}>Total Balance</Text>
          <Text style={[typography.h1, { color: "#fff", marginTop: 4 }]}>{formatCurrency(stats.balance, sym)}</Text>
          <View style={styles.heroRow}>
            <View style={styles.heroPill}>
              <Ionicons name="arrow-down" size={14} color="#fff" />
              <View>
                <Text style={[typography.caption, { color: "rgba(255,255,255,0.7)" }]}>INCOME</Text>
                <Text style={[typography.body, { color: "#fff", fontWeight: "700" }]}>{formatCurrency(stats.income, sym)}</Text>
              </View>
            </View>
            <View style={styles.heroPill}>
              <Ionicons name="arrow-up" size={14} color="#fff" />
              <View>
                <Text style={[typography.caption, { color: "rgba(255,255,255,0.7)" }]}>EXPENSE</Text>
                <Text style={[typography.body, { color: "#fff", fontWeight: "700" }]}>{formatCurrency(stats.expense, sym)}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.quickRow}>
          <TouchableOpacity
            testID="quick-add-expense"
            style={[styles.quickCard, { backgroundColor: colors.surface }]}
            onPress={() => router.push({ pathname: "/transaction/new", params: { type: "expense" } })}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.dangerBg }]}>
              <Ionicons name="remove" size={20} color={colors.danger} />
            </View>
            <Text style={[typography.bodySm, { color: colors.textMain, fontWeight: "600" }]}>Add Expense</Text>
          </TouchableOpacity>
          <TouchableOpacity
            testID="quick-add-income"
            style={[styles.quickCard, { backgroundColor: colors.surface }]}
            onPress={() => router.push({ pathname: "/transaction/new", params: { type: "income" } })}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.successBg }]}>
              <Ionicons name="add" size={20} color={colors.success} />
            </View>
            <Text style={[typography.bodySm, { color: colors.textMain, fontWeight: "600" }]}>Add Income</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          <Card style={[styles.statCard, { flex: 1 }]}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>TODAY SPENT</Text>
            <Text style={[typography.h3, { color: colors.textMain, marginTop: 4 }]}>{formatCurrency(stats.today, sym)}</Text>
          </Card>
          <Card style={[styles.statCard, { flex: 1 }]}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>REMAINING</Text>
            <Text style={[typography.h3, { color: remaining < 0 ? colors.danger : colors.textMain, marginTop: 4 }]}>
              {formatCurrency(remaining, sym)}
            </Text>
          </Card>
        </View>

        <Card style={{ marginTop: spacing.md }}>
          <View style={styles.rowBetween}>
            <Text style={[typography.h3, { color: colors.textMain }]}>Monthly Budget</Text>
            <TouchableOpacity testID="open-budget-btn" onPress={() => router.push("/budget")}>
              <Text style={[typography.bodySm, { color: colors.primary, fontWeight: "600" }]}>Manage</Text>
            </TouchableOpacity>
          </View>
          {totalBudget > 0 ? (
            <>
              <Text style={[typography.body, { color: colors.textMuted, marginTop: 6 }]}>
                {formatCurrency(stats.expense, sym)} of {formatCurrency(totalBudget, sym)}
              </Text>
              <View style={{ marginTop: 12 }}>
                <ProgressBar value={budgetProgress} />
              </View>
              {budgetProgress >= 1 ? (
                <Text style={[typography.bodySm, { color: colors.danger, marginTop: 8 }]}>You've exceeded your budget</Text>
              ) : budgetProgress >= 0.8 ? (
                <Text style={[typography.bodySm, { color: colors.warning, marginTop: 8 }]}>You're approaching your budget limit</Text>
              ) : null}
            </>
          ) : (
            <TouchableOpacity onPress={() => router.push("/budget")} style={{ marginTop: 12 }}>
              <Text style={[typography.body, { color: colors.primary, fontWeight: "600" }]}>Set a monthly budget →</Text>
            </TouchableOpacity>
          )}
        </Card>

        {stats.cats.length > 0 && (
          <Card style={{ marginTop: spacing.md }}>
            <Text style={[typography.h3, { color: colors.textMain, marginBottom: spacing.md }]}>Top Categories</Text>
            {stats.cats.map(([cat, amt]) => {
              const meta = categoryMeta("expense", cat);
              const pct = stats.expense ? amt / stats.expense : 0;
              return (
                <View key={cat} style={{ marginBottom: 12 }}>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <View style={[styles.catDot, { backgroundColor: meta.color }]} />
                      <Text style={[typography.body, { color: colors.textMain }]}>{cat}</Text>
                    </View>
                    <Text style={[typography.body, { color: colors.textMain, fontWeight: "600" }]}>{formatCurrency(amt, sym)}</Text>
                  </View>
                  <View style={{ marginTop: 6 }}>
                    <ProgressBar value={pct} color={meta.color} />
                  </View>
                </View>
              );
            })}
          </Card>
        )}

        <View style={[styles.rowBetween, { marginTop: spacing.lg, marginBottom: spacing.sm }]}>
          <Text style={[typography.h3, { color: colors.textMain }]}>Recent Transactions</Text>
          <TouchableOpacity testID="see-all-tx-btn" onPress={() => router.push("/(tabs)/transactions")}>
            <Text style={[typography.bodySm, { color: colors.primary, fontWeight: "600" }]}>See all</Text>
          </TouchableOpacity>
        </View>
        <Card padded={false}>
          {transactions.slice(0, 5).map((t, i) => {
            const meta = categoryMeta(t.type as any, t.category);
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => router.push({ pathname: "/transaction/[id]", params: { id: t.id } })}
                style={[styles.txRow, i > 0 && { borderTopColor: colors.border, borderTopWidth: 1 }]}
              >
                <View style={[styles.txIcon, { backgroundColor: meta.color + "20" }]}>
                  <Ionicons name={meta.icon as any} size={18} color={meta.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.body, { color: colors.textMain }]} numberOfLines={1}>
                    {t.note || t.category}
                  </Text>
                  <Text style={[typography.bodySm, { color: colors.textMuted }]}>
                    {t.category} • {dateLabel(t.date)}
                  </Text>
                </View>
                <Text style={[typography.body, { color: t.type === "income" ? colors.success : colors.danger, fontWeight: "700" }]}>
                  {t.type === "income" ? "+" : "-"}
                  {formatCurrency(t.amount, sym)}
                </Text>
              </TouchableOpacity>
            );
          })}
          {transactions.length === 0 && (
            <View style={{ padding: spacing.lg, alignItems: "center" }}>
              <Text style={[typography.body, { color: colors.textMuted }]}>No transactions yet</Text>
            </View>
          )}
        </Card>

        {upcomingBills.length > 0 && (
          <>
            <View style={[styles.rowBetween, { marginTop: spacing.lg, marginBottom: spacing.sm }]}>
              <Text style={[typography.h3, { color: colors.textMain }]}>Upcoming Bills</Text>
              <TouchableOpacity onPress={() => router.push("/bills")}>
                <Text style={[typography.bodySm, { color: colors.primary, fontWeight: "600" }]}>View all</Text>
              </TouchableOpacity>
            </View>
            <Card padded={false}>
              {upcomingBills.map((b, i) => (
                <View key={b.id} style={[styles.txRow, i > 0 && { borderTopColor: colors.border, borderTopWidth: 1 }]}>
                  <View style={[styles.txIcon, { backgroundColor: colors.warningBg }]}>
                    <Ionicons name="alarm-outline" size={18} color={colors.warning} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.body, { color: colors.textMain }]}>{b.title}</Text>
                    <Text style={[typography.bodySm, { color: colors.textMuted }]}>Due {dateLabel(b.dueDate)}</Text>
                  </View>
                  <Text style={[typography.body, { color: colors.textMain, fontWeight: "700" }]}>{formatCurrency(b.amount, sym)}</Text>
                </View>
              ))}
            </Card>
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.lg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.lg },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  heroCard: { borderRadius: radii.card, padding: spacing.lg },
  heroRow: { flexDirection: "row", gap: 12, marginTop: spacing.lg },
  heroPill: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(255,255,255,0.12)", padding: 10, borderRadius: 14 },
  quickRow: { flexDirection: "row", gap: 12, marginTop: spacing.md },
  quickCard: { flex: 1, padding: spacing.md, borderRadius: radii.card, flexDirection: "row", alignItems: "center", gap: 10 },
  quickIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  statsRow: { flexDirection: "row", gap: 12, marginTop: spacing.md },
  statCard: {},
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  catDot: { width: 10, height: 10, borderRadius: 5 },
  txRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  txIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
