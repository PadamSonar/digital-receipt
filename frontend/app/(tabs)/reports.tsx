import React, { useMemo } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/src/contexts/ThemeContext";
import { useData } from "@/src/contexts/DataContext";
import { categoryMeta } from "@/src/constants/categories";
import { formatCurrency, isSameMonth } from "@/src/utils/format";
import { spacing, typography } from "@/src/theme";
import Card from "@/src/components/Card";
import ProgressBar from "@/src/components/ProgressBar";
import BarChart from "@/src/components/BarChart";

export default function Reports() {
  const { colors } = useTheme();
  const { transactions, settings } = useData();
  const sym = settings.currencySymbol;

  const data = useMemo(() => {
    const now = new Date();
    // Last 6 months income vs expense
    const months: { label: string; year: number; month: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleDateString("en-IN", { month: "short" }),
        year: d.getFullYear(),
        month: d.getMonth(),
      });
    }
    const incomeVals: number[] = [];
    const expenseVals: number[] = [];
    let bestMonth: { label: string; saved: number } | null = null;
    let worstMonth: { label: string; saved: number } | null = null;
    months.forEach((mo) => {
      let inc = 0,
        exp = 0;
      for (const t of transactions) {
        if (isSameMonth(t.date, mo.year, mo.month)) {
          if (t.type === "income") inc += t.amount;
          else exp += t.amount;
        }
      }
      incomeVals.push(inc);
      expenseVals.push(exp);
      const saved = inc - exp;
      if (!bestMonth || saved > bestMonth.saved) bestMonth = { label: mo.label, saved };
      if (!worstMonth || saved < worstMonth.saved) worstMonth = { label: mo.label, saved };
    });

    // Current month categories
    const y = now.getFullYear();
    const m = now.getMonth();
    const catMap = new Map<string, number>();
    let totalExp = 0;
    for (const t of transactions) {
      if (t.type === "expense" && isSameMonth(t.date, y, m)) {
        catMap.set(t.category, (catMap.get(t.category) || 0) + t.amount);
        totalExp += t.amount;
      }
    }
    const topCats = Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]);

    // Daily trend last 7 days
    const trend: { label: string; value: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const ds = d.toISOString().slice(0, 10);
      let v = 0;
      for (const t of transactions) {
        if (t.type === "expense" && t.date.slice(0, 10) === ds) v += t.amount;
      }
      trend.push({ label: d.toLocaleDateString("en-IN", { weekday: "short" }), value: v });
    }

    // Insight: this vs last month for top category
    let insight = "";
    if (topCats.length > 0) {
      const top = topCats[0];
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      let prev = 0;
      for (const t of transactions) {
        if (t.type === "expense" && t.category === top[0] && isSameMonth(t.date, lastMonth.getFullYear(), lastMonth.getMonth())) {
          prev += t.amount;
        }
      }
      if (prev > 0) {
        const diff = ((top[1] - prev) / prev) * 100;
        insight =
          diff > 0
            ? `Your ${top[0]} expense increased ${diff.toFixed(0)}% from last month.`
            : `Great! ${top[0]} expense decreased ${Math.abs(diff).toFixed(0)}% from last month.`;
      } else {
        insight = `You spent most on ${top[0]} this month.`;
      }
    }

    return { months, incomeVals, expenseVals, topCats, totalExp, trend, bestMonth, worstMonth, insight };
  }, [transactions]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[typography.h2, { color: colors.textMain, marginBottom: spacing.md }]}>Reports</Text>

        <Card>
          <Text style={[typography.h3, { color: colors.textMain, marginBottom: spacing.md }]}>Income vs Expense</Text>
          <BarChart
            labels={data.months.map((m) => m.label)}
            series={[
              { label: "Income", values: data.incomeVals, color: colors.success },
              { label: "Expense", values: data.expenseVals, color: colors.danger },
            ]}
          />
        </Card>

        <Card style={{ marginTop: spacing.md }}>
          <Text style={[typography.h3, { color: colors.textMain, marginBottom: spacing.md }]}>Daily Spending (7 days)</Text>
          <BarChart
            labels={data.trend.map((t) => t.label)}
            series={[{ label: "Spent", values: data.trend.map((t) => t.value), color: colors.primary }]}
          />
        </Card>

        <Card style={{ marginTop: spacing.md }}>
          <Text style={[typography.h3, { color: colors.textMain, marginBottom: spacing.md }]}>Top Categories — This Month</Text>
          {data.topCats.length === 0 ? (
            <Text style={[typography.body, { color: colors.textMuted }]}>No expenses recorded yet.</Text>
          ) : (
            data.topCats.slice(0, 5).map(([cat, amt]) => {
              const meta = categoryMeta("expense", cat);
              const pct = data.totalExp ? amt / data.totalExp : 0;
              return (
                <View key={cat} style={{ marginBottom: 12 }}>
                  <View style={styles.rowBetween}>
                    <Text style={[typography.body, { color: colors.textMain }]}>{cat}</Text>
                    <Text style={[typography.body, { color: colors.textMain, fontWeight: "600" }]}>{formatCurrency(amt, sym)}</Text>
                  </View>
                  <View style={{ marginTop: 6 }}>
                    <ProgressBar value={pct} color={meta.color} />
                  </View>
                </View>
              );
            })
          )}
        </Card>

        <View style={[styles.row, { marginTop: spacing.md, gap: 12 }]}>
          <Card style={{ flex: 1 }}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>BEST MONTH</Text>
            <Text style={[typography.h3, { color: colors.success, marginTop: 4 }]}>{data.bestMonth?.label || "-"}</Text>
            <Text style={[typography.bodySm, { color: colors.textMuted }]}>{formatCurrency(data.bestMonth?.saved || 0, sym)} saved</Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>TOUGHEST MONTH</Text>
            <Text style={[typography.h3, { color: colors.danger, marginTop: 4 }]}>{data.worstMonth?.label || "-"}</Text>
            <Text style={[typography.bodySm, { color: colors.textMuted }]}>{formatCurrency(data.worstMonth?.saved || 0, sym)} net</Text>
          </Card>
        </View>

        {data.insight ? (
          <Card style={{ marginTop: spacing.md, backgroundColor: colors.primarySoft }}>
            <Text style={[typography.bodySm, { color: colors.primary, fontWeight: "700", letterSpacing: 0.5 }]}>INSIGHT</Text>
            <Text style={[typography.body, { color: colors.textMain, marginTop: 6 }]}>{data.insight}</Text>
          </Card>
        ) : null}
        <View style={{ height: 120 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.lg },
  row: { flexDirection: "row" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
