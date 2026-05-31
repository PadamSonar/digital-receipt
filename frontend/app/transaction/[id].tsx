import React, { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, Modal } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/contexts/ThemeContext";
import { useData } from "@/src/contexts/DataContext";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_MODES, categoryMeta } from "@/src/constants/categories";
import Input from "@/src/components/Input";
import PrimaryButton from "@/src/components/PrimaryButton";
import { spacing, typography, radii } from "@/src/theme";
import { formatDate } from "@/src/utils/format";

export default function EditOrNewTransaction() {
  const router = useRouter();
  const { id, type: initialType } = useLocalSearchParams<{ id?: string; type?: string }>();
  const { colors } = useTheme();
  const { transactions, settings, addTransaction, updateTransaction, deleteTransaction } = useData();

  const editing = id && id !== "new" ? transactions.find((t) => t.id === id) : undefined;

  const [type, setType] = useState<"income" | "expense">(
    (editing?.type as any) || (initialType === "income" ? "income" : "expense"),
  );
  const [amount, setAmount] = useState<string>(editing ? String(editing.amount) : "");
  const cats = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const [category, setCategory] = useState<string>(editing?.category || cats[0].name);
  const [paymentMode, setPaymentMode] = useState<string>(editing?.paymentMode || "UPI");
  const [date, setDate] = useState<Date>(editing ? new Date(editing.date) : new Date());
  const [note, setNote] = useState<string>(editing?.note || "");
  const [showDate, setShowDate] = useState(false);

  useEffect(() => {
    if (!cats.find((c) => c.name === category)) setCategory(cats[0].name);
  }, [type]);

  const save = async () => {
    const amt = parseFloat(amount);
    if (!amount || isNaN(amt) || amt <= 0) {
      Alert.alert("Invalid amount", "Please enter a positive amount.");
      return;
    }
    const payload = {
      type,
      amount: amt,
      category,
      paymentMode,
      date: date.toISOString(),
      note: note.trim(),
    };
    if (editing) {
      await updateTransaction(editing.id, payload);
    } else {
      await addTransaction(payload as any);
    }
    router.back();
  };

  const remove = () => {
    if (!editing) return;
    Alert.alert("Delete transaction?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteTransaction(editing.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Ionicons name="close" size={26} color={colors.textMain} />
          </TouchableOpacity>
          <Text style={[typography.h3, { color: colors.textMain }]}>{editing ? "Edit Transaction" : "Add Transaction"}</Text>
          {editing ? (
            <TouchableOpacity testID="tx-delete-btn" onPress={remove} style={styles.iconBtn}>
              <Ionicons name="trash-outline" size={22} color={colors.danger} />
            </TouchableOpacity>
          ) : (
            <View style={styles.iconBtn} />
          )}
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={[styles.typeToggle, { backgroundColor: colors.surfaceAlt }]}>
            {(["expense", "income"] as const).map((tp) => (
              <TouchableOpacity
                key={tp}
                testID={`type-${tp}`}
                onPress={() => setType(tp)}
                style={[
                  styles.typeBtn,
                  type === tp && { backgroundColor: colors.surface },
                ]}
              >
                <Text style={[typography.body, { color: type === tp ? (tp === "income" ? colors.success : colors.danger) : colors.textMuted, fontWeight: "700", textTransform: "capitalize" }]}>{tp}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.amountWrap, { backgroundColor: colors.surface }]}>
            <Text style={[typography.bodySm, { color: colors.textMuted }]}>AMOUNT</Text>
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 6 }}>
              <Text style={[styles.bigSym, { color: colors.textMain }]}>{settings.currencySymbol}</Text>
              <Input
                testID="tx-amount-input"
                value={amount}
                onChangeText={setAmount}
                placeholder="0"
                keyboardType="decimal-pad"
                containerStyle={{ flex: 1, marginBottom: 0 }}
                style={{ fontSize: 36, fontWeight: "700" }}
              />
            </View>
          </View>

          <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.lg, marginBottom: 8 }]}>CATEGORY</Text>
          <View style={styles.catGrid}>
            {cats.map((c) => {
              const active = category === c.name;
              return (
                <TouchableOpacity
                  key={c.name}
                  testID={`cat-${c.name}`}
                  onPress={() => setCategory(c.name)}
                  style={[styles.catChip, { backgroundColor: active ? c.color + "20" : colors.surface, borderColor: active ? c.color : "transparent" }]}
                >
                  <Ionicons name={c.icon as any} size={16} color={active ? c.color : colors.textMuted} />
                  <Text style={[typography.bodySm, { color: active ? c.color : colors.textMain, fontWeight: "600" }]}>{c.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.lg, marginBottom: 8 }]}>PAYMENT MODE</Text>
          <View style={styles.catGrid}>
            {PAYMENT_MODES.map((p) => {
              const active = paymentMode === p;
              return (
                <TouchableOpacity
                  key={p}
                  testID={`pm-${p}`}
                  onPress={() => setPaymentMode(p)}
                  style={[styles.catChip, { backgroundColor: active ? colors.primarySoft : colors.surface, borderColor: active ? colors.primary : "transparent" }]}
                >
                  <Text style={[typography.bodySm, { color: active ? colors.primary : colors.textMain, fontWeight: "600" }]}>{p}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            testID="tx-date-btn"
            onPress={() => setShowDate(true)}
            style={[styles.row, { backgroundColor: colors.surface, marginTop: spacing.lg }]}
          >
            <Ionicons name="calendar-outline" size={20} color={colors.textMuted} />
            <Text style={[typography.body, { color: colors.textMain, flex: 1 }]}>{formatDate(date.toISOString())}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={{ marginTop: spacing.md }}>
            <Input
              testID="tx-note-input"
              label="Note (optional)"
              value={note}
              onChangeText={setNote}
              placeholder="Add a note"
              multiline
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton testID="tx-save-btn" title={editing ? "Save Changes" : "Save Transaction"} onPress={save} />
        </View>
      </KeyboardAvoidingView>

      <SimpleDatePicker visible={showDate} initial={date} onClose={() => setShowDate(false)} onPick={(d) => { setDate(d); setShowDate(false); }} />
    </SafeAreaView>
  );
}

function SimpleDatePicker({ visible, initial, onClose, onPick }: { visible: boolean; initial: Date; onClose: () => void; onPick: (d: Date) => void }) {
  const { colors } = useTheme();
  const [year, setYear] = useState(initial.getFullYear());
  const [month, setMonth] = useState(initial.getMonth());
  const [day, setDay] = useState(initial.getDate());

  const days = new Date(year, month + 1, 0).getDate();
  const monthName = new Date(year, month, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={[dpStyles.bg]}>
        <View style={[dpStyles.sheet, { backgroundColor: colors.surface }]}>
          <View style={dpStyles.head}>
            <TouchableOpacity onPress={() => { const d = new Date(year, month - 1, 1); setYear(d.getFullYear()); setMonth(d.getMonth()); }}>
              <Ionicons name="chevron-back" size={22} color={colors.textMain} />
            </TouchableOpacity>
            <Text style={[typography.h3, { color: colors.textMain }]}>{monthName}</Text>
            <TouchableOpacity onPress={() => { const d = new Date(year, month + 1, 1); setYear(d.getFullYear()); setMonth(d.getMonth()); }}>
              <Ionicons name="chevron-forward" size={22} color={colors.textMain} />
            </TouchableOpacity>
          </View>
          <View style={dpStyles.grid}>
            {Array.from({ length: days }, (_, i) => i + 1).map((d) => (
              <TouchableOpacity
                key={d}
                onPress={() => setDay(d)}
                style={[dpStyles.cell, { backgroundColor: day === d ? colors.primary : "transparent" }]}
              >
                <Text style={[typography.body, { color: day === d ? colors.onPrimary : colors.textMain }]}>{d}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 8, marginTop: spacing.md }}>
            <PrimaryButton title="Cancel" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            <PrimaryButton title="Set Date" onPress={() => onPick(new Date(year, month, day))} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: spacing.md },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  scroll: { padding: spacing.lg, paddingTop: 0 },
  typeToggle: { flexDirection: "row", padding: 4, borderRadius: radii.button },
  typeBtn: { flex: 1, paddingVertical: 12, alignItems: "center", borderRadius: radii.button - 4 },
  amountWrap: { padding: spacing.md, borderRadius: radii.card, marginTop: spacing.md },
  bigSym: { fontSize: 32, fontWeight: "700", marginRight: 4, marginBottom: 2 },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catChip: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 100, gap: 6, borderWidth: 1.5 },
  row: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: radii.input, gap: 12 },
  footer: { padding: spacing.lg, paddingTop: spacing.sm },
});

const dpStyles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.lg },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: "center", justifyContent: "center", borderRadius: 100 },
});
