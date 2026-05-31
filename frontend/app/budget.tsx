import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/contexts/ThemeContext";
import { useData } from "@/src/contexts/DataContext";
import { EXPENSE_CATEGORIES, categoryMeta } from "@/src/constants/categories";
import { formatCurrency, isSameMonth, monthLabel } from "@/src/utils/format";
import Card from "@/src/components/Card";
import Input from "@/src/components/Input";
import ProgressBar from "@/src/components/ProgressBar";
import PrimaryButton from "@/src/components/PrimaryButton";
import { spacing, typography, radii } from "@/src/theme";

export default function BudgetScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { transactions, budgets, settings, upsertBudget } = useData();
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  const existing = budgets.find((b) => b.year === y && b.month === m);
  const [total, setTotal] = useState<string>(existing ? String(existing.totalBudget) : "");
  const [catBudgets, setCatBudgets] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(existing?.categoryBudgets || {}).map(([k, v]) => [k, String(v)])),
  );

  const spentMap = useMemo(() => {
    const map = new Map<string, number>();
    let totalSpent = 0;
    for (const t of transactions) {
      if (t.type === "expense" && isSameMonth(t.date, y, m)) {
        map.set(t.category, (map.get(t.category) || 0) + t.amount);
        totalSpent += t.amount;
      }
    }
    return { map, totalSpent };
  }, [transactions, y, m]);

  const totalNum = parseFloat(total) || 0;
  const totalProgress = totalNum ? spentMap.totalSpent / totalNum : 0;

  const save = async () => {
    if (totalNum < 0) { Alert.alert("Invalid", "Budget must be a positive number"); return; }
    const catNums: Record<string, number> = {};
    for (const [k, v] of Object.entries(catBudgets)) {
      const n = parseFloat(v);
      if (!isNaN(n) && n > 0) catNums[k] = n;
    }
    await upsertBudget({ id: existing?.id, year: y, month: m, totalBudget: totalNum, categoryBudgets: catNums });
    Alert.alert("Saved", "Budget updated.");
  };

  const sym = settings.currencySymbol;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top"]}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={26} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={[typography.h3, { color: colors.textMain }]}>Budget</Text>
        <View style={styles.iconBtn} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[typography.caption, { color: colors.textMuted, marginBottom: 8 }]}>{monthLabel(y, m).toUpperCase()}</Text>

        <Card>
          <Text style={[typography.h3, { color: colors.textMain }]}>Monthly Budget</Text>
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: spacing.sm, gap: 8 }}>
            <Text style={[typography.h2, { color: colors.textMuted }]}>{sym}</Text>
            <Input
              testID="budget-total-input"
              value={total}
              onChangeText={setTotal}
              placeholder="0"
              keyboardType="decimal-pad"
              containerStyle={{ flex: 1, marginBottom: 0 }}
              style={{ fontSize: 24, fontWeight: "700" }}
            />
          </View>
          {totalNum > 0 && (
            <>
              <Text style={[typography.bodySm, { color: colors.textMuted, marginTop: spacing.sm }]}>
                Spent {formatCurrency(spentMap.totalSpent, sym)} of {formatCurrency(totalNum, sym)}
              </Text>
              <View style={{ marginTop: 8 }}>
                <ProgressBar value={totalProgress} />
              </View>
              {totalProgress >= 1 ? (
                <Text style={[typography.bodySm, { color: colors.danger, marginTop: 8 }]}>⚠️ Over budget by {formatCurrency(spentMap.totalSpent - totalNum, sym)}</Text>
              ) : totalProgress >= 0.8 ? (
                <Text style={[typography.bodySm, { color: colors.warning, marginTop: 8 }]}>You've used over 80% of your budget</Text>
              ) : null}
            </>
          )}
        </Card>

        <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.lg, marginBottom: 8 }]}>CATEGORY BUDGETS</Text>
        {EXPENSE_CATEGORIES.map((c) => {
          const spent = spentMap.map.get(c.name) || 0;
          const v = parseFloat(catBudgets[c.name] || "0") || 0;
          const prog = v ? spent / v : 0;
          return (
            <Card key={c.name} style={{ marginBottom: 10 }}>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={[styles.iconBox, { backgroundColor: c.color + "20" }]}>
                    <Ionicons name={c.icon as any} size={18} color={c.color} />
                  </View>
                  <Text style={[typography.body, { color: colors.textMain, fontWeight: "600" }]}>{c.name}</Text>
                </View>
                <Text style={[typography.bodySm, { color: colors.textMuted }]}>Spent {formatCurrency(spent, sym)}</Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8, gap: 8 }}>
                <Text style={[typography.bodySm, { color: colors.textMuted }]}>{sym}</Text>
                <Input
                  value={catBudgets[c.name] || ""}
                  onChangeText={(t) => setCatBudgets({ ...catBudgets, [c.name]: t })}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  containerStyle={{ flex: 1, marginBottom: 0 }}
                />
              </View>
              {v > 0 && (
                <View style={{ marginTop: 8 }}>
                  <ProgressBar value={prog} />
                </View>
              )}
            </Card>
          );
        })}

        <PrimaryButton testID="budget-save-btn" title="Save Budget" onPress={save} style={{ marginTop: spacing.md }} />
        <View style={{ height: 60 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  scroll: { padding: spacing.lg },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
