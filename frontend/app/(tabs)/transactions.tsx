import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, FlatList, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/contexts/ThemeContext";
import { useData, Transaction } from "@/src/contexts/DataContext";
import { categoryMeta, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/src/constants/categories";
import { formatCurrency, dateLabel, groupByDate } from "@/src/utils/format";
import { spacing, typography, radii } from "@/src/theme";

type Filter = "all" | "income" | "expense";

export default function TransactionsList() {
  const { colors } = useTheme();
  const { transactions, settings, deleteTransaction } = useData();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<string | null>(null);
  const [showCats, setShowCats] = useState(false);

  const filtered = useMemo(() => {
    let list = [...transactions];
    if (filter !== "all") list = list.filter((t) => t.type === filter);
    if (catFilter) list = list.filter((t) => t.category === catFilter);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (t) => t.note?.toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || t.paymentMode.toLowerCase().includes(q),
      );
    }
    list.sort((a, b) => (a.date < b.date ? 1 : -1));
    return list;
  }, [transactions, filter, query, catFilter]);

  const grouped = useMemo(() => groupByDate(filtered), [filtered]);
  const sym = settings.currencySymbol;

  const confirmDelete = (t: Transaction) => {
    Alert.alert("Delete transaction?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteTransaction(t.id),
      },
    ]);
  };

  const allCats = [...new Set(transactions.map((t) => t.category))];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top"]}>
      <View style={styles.headerRow}>
        <Text style={[typography.h2, { color: colors.textMain }]}>Transactions</Text>
      </View>

      <View style={[styles.searchBox, { backgroundColor: colors.surfaceAlt }]}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          testID="tx-search-input"
          placeholder="Search transactions"
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
          style={[styles.searchInput, { color: colors.textMain }]}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery("")}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.filterRow}>
        {(["all", "income", "expense"] as Filter[]).map((f) => (
          <TouchableOpacity
            key={f}
            testID={`filter-${f}`}
            onPress={() => setFilter(f)}
            style={[
              styles.chip,
              {
                backgroundColor: filter === f ? colors.primary : colors.surfaceAlt,
              },
            ]}
          >
            <Text style={[typography.bodySm, { color: filter === f ? colors.onPrimary : colors.textMain, fontWeight: "600", textTransform: "capitalize" }]}>
              {f}
            </Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          testID="filter-category-btn"
          onPress={() => setShowCats(!showCats)}
          style={[styles.chip, { backgroundColor: catFilter ? colors.primary : colors.surfaceAlt, flexDirection: "row", alignItems: "center", gap: 4 }]}
        >
          <Ionicons name="funnel-outline" size={14} color={catFilter ? colors.onPrimary : colors.textMain} />
          <Text style={[typography.bodySm, { color: catFilter ? colors.onPrimary : colors.textMain, fontWeight: "600" }]}>
            {catFilter || "Category"}
          </Text>
        </TouchableOpacity>
      </View>

      {showCats && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 8, paddingVertical: 4 }}>
          <TouchableOpacity onPress={() => { setCatFilter(null); setShowCats(false); }} style={[styles.catChip, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[typography.bodySm, { color: colors.textMain }]}>All</Text>
          </TouchableOpacity>
          {allCats.map((c) => (
            <TouchableOpacity key={c} onPress={() => { setCatFilter(c); setShowCats(false); }} style={[styles.catChip, { backgroundColor: colors.surfaceAlt }]}>
              <Text style={[typography.bodySm, { color: colors.textMain }]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <FlatList
        data={grouped}
        keyExtractor={(g) => g.date}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
        renderItem={({ item }) => (
          <View style={{ marginBottom: spacing.md }}>
            <Text style={[typography.caption, { color: colors.textMuted, marginBottom: 8 }]}>{dateLabel(item.date)}</Text>
            <View style={[styles.groupCard, { backgroundColor: colors.surface }]}>
              {item.items.map((t, idx) => {
                const meta = categoryMeta(t.type as any, t.category);
                return (
                  <TouchableOpacity
                    key={t.id}
                    onPress={() => router.push({ pathname: "/transaction/[id]", params: { id: t.id } })}
                    onLongPress={() => confirmDelete(t)}
                    style={[styles.txRow, idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
                  >
                    <View style={[styles.txIcon, { backgroundColor: meta.color + "20" }]}>
                      <Ionicons name={meta.icon as any} size={18} color={meta.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[typography.body, { color: colors.textMain }]} numberOfLines={1}>{t.note || t.category}</Text>
                      <Text style={[typography.bodySm, { color: colors.textMuted }]}>{t.category} • {t.paymentMode}</Text>
                    </View>
                    <Text style={[typography.body, { color: t.type === "income" ? colors.success : colors.danger, fontWeight: "700" }]}>
                      {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount, sym)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={{ alignItems: "center", marginTop: 40 }}>
            <Ionicons name="receipt-outline" size={48} color={colors.textMuted} />
            <Text style={[typography.body, { color: colors.textMuted, marginTop: 12 }]}>No transactions found</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerRow: { padding: spacing.lg, paddingBottom: spacing.sm },
  searchBox: { marginHorizontal: spacing.lg, height: 48, borderRadius: radii.input, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 8 },
  searchInput: { flex: 1, fontSize: 15, fontWeight: "500" },
  filterRow: { flexDirection: "row", paddingHorizontal: spacing.lg, marginTop: spacing.md, gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 100 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 100 },
  groupCard: { borderRadius: radii.card, overflow: "hidden" },
  txRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  txIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
