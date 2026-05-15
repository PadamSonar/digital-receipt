import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useTheme } from "@/src/context/ThemeContext";
import { useAuth } from "@/src/context/AuthContext";
import { api, Receipt } from "@/src/lib/api";
import { formatAmount, formatDateShort } from "@/src/lib/format";
import { CATEGORIES, CATEGORY_COLORS, CATEGORY_ICONS, sharedShadow } from "@/src/lib/theme";

type SortKey = "newest" | "oldest" | "highest" | "lowest";

export default function ReceiptsList() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();

  const [items, setItems] = useState<Receipt[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(null); // YYYY-MM
  const [sort, setSort] = useState<SortKey>("newest");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.listReceipts();
      setItems(r);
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

  const months = useMemo(() => {
    const set = new Set<string>();
    items.forEach((r) => {
      const m = String(r.receiptDate || "").slice(0, 7);
      if (m) set.add(m);
    });
    return Array.from(set).sort().reverse();
  }, [items]);

  const filtered = useMemo(() => {
    let list = items;
    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.shopName.toLowerCase().includes(s) ||
          r.category.toLowerCase().includes(s) ||
          (r.notes || "").toLowerCase().includes(s)
      );
    }
    if (category) list = list.filter((r) => r.category === category);
    if (month) list = list.filter((r) => String(r.receiptDate || "").startsWith(month));
    const sorted = list.slice();
    sorted.sort((a, b) => {
      if (sort === "newest") return (b.receiptDate || "").localeCompare(a.receiptDate || "");
      if (sort === "oldest") return (a.receiptDate || "").localeCompare(b.receiptDate || "");
      if (sort === "highest") return b.amount - a.amount;
      return a.amount - b.amount;
    });
    return sorted;
  }, [items, search, category, month, sort]);

  const currency = user?.currency || "INR";

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]} edges={["top"]} testID="receipts-screen">
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: theme.text }]}>Receipts</Text>
        <Text style={[styles.count, { color: theme.textSubtle }]}>{filtered.length} items</Text>
      </View>

      <View style={[styles.searchWrap, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="search-outline" size={18} color={theme.textSubtle} />
        <TextInput
          testID="receipts-search-input"
          value={search}
          onChangeText={setSearch}
          placeholder="Search shop, category, note..."
          placeholderTextColor={theme.textSubtle}
          style={[styles.searchInput, { color: theme.text }]}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch("")} testID="receipts-search-clear">
            <Ionicons name="close-circle" size={18} color={theme.textSubtle} />
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        <Chip
          label="All"
          active={!category}
          onPress={() => setCategory(null)}
          theme={theme}
          testID="chip-all"
        />
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={c}
            active={category === c}
            onPress={() => setCategory(category === c ? null : c)}
            color={CATEGORY_COLORS[c]}
            theme={theme}
            testID={`chip-cat-${c}`}
          />
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        <Chip
          label="All months"
          active={!month}
          onPress={() => setMonth(null)}
          theme={theme}
          testID="chip-month-all"
        />
        {months.map((m) => (
          <Chip
            key={m}
            label={m}
            active={month === m}
            onPress={() => setMonth(month === m ? null : m)}
            theme={theme}
            testID={`chip-month-${m}`}
          />
        ))}
        <View style={{ width: 8 }} />
        <SortChip
          theme={theme}
          sort={sort}
          onChange={(s) => setSort(s)}
        />
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 140, gap: 10 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />}
        ListEmptyComponent={
          <View style={[styles.empty, { backgroundColor: theme.surface, borderColor: theme.border }]} testID="receipts-empty">
            <View style={[styles.emptyIcon, { backgroundColor: theme.muted }]}>
              <Ionicons name="receipt-outline" size={28} color={theme.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No receipts found</Text>
            <Text style={[styles.emptyBody, { color: theme.textSubtle }]}>
              {items.length === 0
                ? "Start by scanning your first receipt."
                : "Try changing search or filters."}
            </Text>
            {items.length === 0 ? (
              <TouchableOpacity
                onPress={() => router.push("/(tabs)/add")}
                style={[styles.emptyBtn, { backgroundColor: theme.primary }]}
                testID="receipts-empty-add"
              >
                <Ionicons name="add" size={18} color={theme.primaryForeground} />
                <Text style={{ color: theme.primaryForeground, fontWeight: "700" }}>Add Receipt</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            testID={`receipts-row-${item.id}`}
            style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }, sharedShadow.soft]}
            activeOpacity={0.85}
            onPress={() => router.push(`/receipt/${item.id}`)}
          >
            {item.receiptImage ? (
              <Image source={{ uri: item.receiptImage }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, { backgroundColor: theme.muted, alignItems: "center", justifyContent: "center" }]}>
                <Ionicons name={(CATEGORY_ICONS[item.category] || "receipt-outline") as any} size={22} color={CATEGORY_COLORS[item.category] || theme.primary} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={[styles.shopName, { color: theme.text }]} numberOfLines={1}>
                {item.shopName || "Untitled"}
              </Text>
              <View style={styles.metaRow}>
                <Ionicons name="calendar-outline" size={12} color={theme.textSubtle} />
                <Text style={[styles.metaText, { color: theme.textSubtle }]} numberOfLines={1}>
                  {formatDateShort(item.receiptDate)}
                </Text>
                <View style={[styles.dotSep, { backgroundColor: theme.border }]} />
                <Text style={[styles.metaCat, { color: CATEGORY_COLORS[item.category] || theme.primary }]} numberOfLines={1}>
                  {item.category}
                </Text>
              </View>
            </View>
            <Text style={[styles.amt, { color: theme.text }]}>{formatAmount(item.amount, currency)}</Text>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

function Chip({
  label,
  active,
  onPress,
  color,
  theme,
  testID,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  color?: string;
  theme: any;
  testID?: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      activeOpacity={0.85}
      style={[
        chipStyles.chip,
        {
          backgroundColor: active ? theme.primary : theme.surface,
          borderColor: active ? theme.primary : theme.border,
        },
      ]}
    >
      {color ? (
        <View style={[chipStyles.dot, { backgroundColor: active ? theme.primaryForeground : color }]} />
      ) : null}
      <Text
        style={{
          color: active ? theme.primaryForeground : theme.text,
          fontWeight: "600",
          fontSize: 12.5,
        }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function SortChip({
  theme,
  sort,
  onChange,
}: {
  theme: any;
  sort: SortKey;
  onChange: (s: SortKey) => void;
}) {
  const order: SortKey[] = ["newest", "oldest", "highest", "lowest"];
  const labels: Record<SortKey, string> = {
    newest: "Latest",
    oldest: "Oldest",
    highest: "Highest",
    lowest: "Lowest",
  };
  const next = order[(order.indexOf(sort) + 1) % order.length];
  return (
    <TouchableOpacity
      testID="receipts-sort-chip"
      onPress={() => onChange(next)}
      activeOpacity={0.85}
      style={[
        chipStyles.chip,
        { backgroundColor: theme.muted, borderColor: theme.border },
      ]}
    >
      <Ionicons name="swap-vertical-outline" size={13} color={theme.text} />
      <Text style={{ color: theme.text, fontWeight: "700", fontSize: 12.5 }}>{labels[sort]}</Text>
    </TouchableOpacity>
  );
}

const chipStyles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
    gap: 6,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerRow: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  count: { fontSize: 13 },
  searchWrap: {
    marginHorizontal: 16,
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  searchInput: { flex: 1, fontSize: 14 },
  chipsRow: { paddingHorizontal: 16, paddingVertical: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  thumb: { width: 52, height: 52, borderRadius: 12 },
  shopName: { fontSize: 14.5, fontWeight: "700" },
  metaRow: { flexDirection: "row", alignItems: "center", marginTop: 4, gap: 6 },
  metaText: { fontSize: 12 },
  dotSep: { width: 3, height: 3, borderRadius: 2 },
  metaCat: { fontSize: 12, fontWeight: "700" },
  amt: { fontSize: 15, fontWeight: "800" },
  empty: { borderRadius: 20, padding: 28, borderWidth: 1, alignItems: "center", marginTop: 12 },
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
});
