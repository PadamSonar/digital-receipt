import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/contexts/ThemeContext";
import { useData, Bill } from "@/src/contexts/DataContext";
import { formatCurrency, formatDate } from "@/src/utils/format";
import Card from "@/src/components/Card";
import Input from "@/src/components/Input";
import PrimaryButton from "@/src/components/PrimaryButton";
import Empty from "@/src/components/Empty";
import { spacing, typography } from "@/src/theme";

const REPEAT_OPTIONS: Bill["repeatType"][] = ["weekly", "monthly", "yearly"];

export default function BillsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { bills, settings, addBill, updateBill, deleteBill } = useData();
  const [modal, setModal] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 7); return d; });
  const [repeat, setRepeat] = useState<Bill["repeatType"]>("monthly");

  const now = new Date(); now.setHours(0, 0, 0, 0);
  const upcoming = bills.filter((b) => !b.isPaid && new Date(b.dueDate) >= now).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  const overdue = bills.filter((b) => !b.isPaid && new Date(b.dueDate) < now).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  const paid = bills.filter((b) => b.isPaid);
  const sym = settings.currencySymbol;

  const reset = () => { setTitle(""); setAmount(""); setRepeat("monthly"); const d = new Date(); d.setDate(d.getDate() + 7); setDate(d); };

  const save = async () => {
    const amt = parseFloat(amount);
    if (!title.trim()) { Alert.alert("Invalid", "Title required"); return; }
    if (!amt || amt <= 0) { Alert.alert("Invalid", "Enter valid amount"); return; }
    await addBill({ title: title.trim(), amount: amt, dueDate: date.toISOString(), repeatType: repeat, isPaid: false });
    setModal(false); reset();
  };

  const togglePaid = (b: Bill) => updateBill(b.id, { isPaid: !b.isPaid });
  const remove = (b: Bill) => Alert.alert("Delete bill?", "", [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: () => deleteBill(b.id) }]);

  const renderBill = (b: Bill, isOverdue?: boolean) => (
    <TouchableOpacity key={b.id} onLongPress={() => remove(b)} style={styles.billRow}>
      <View style={[styles.icon, { backgroundColor: (isOverdue ? colors.dangerBg : colors.warningBg) }]}>
        <Ionicons name={b.isPaid ? "checkmark-circle" : isOverdue ? "alert-circle-outline" : "alarm-outline"} size={20} color={b.isPaid ? colors.success : isOverdue ? colors.danger : colors.warning} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[typography.body, { color: colors.textMain, fontWeight: "600", textDecorationLine: b.isPaid ? "line-through" : "none" }]}>{b.title}</Text>
        <Text style={[typography.bodySm, { color: colors.textMuted, textTransform: "capitalize" }]}>{b.repeatType} • Due {formatDate(b.dueDate)}</Text>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={[typography.body, { color: colors.textMain, fontWeight: "700" }]}>{formatCurrency(b.amount, sym)}</Text>
        <TouchableOpacity testID={`bill-toggle-${b.id}`} onPress={() => togglePaid(b)} style={{ marginTop: 4 }}>
          <Text style={[typography.bodySm, { color: colors.primary, fontWeight: "600" }]}>{b.isPaid ? "Mark unpaid" : "Mark paid"}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top"]}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={26} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={[typography.h3, { color: colors.textMain }]}>Bills & Reminders</Text>
        <TouchableOpacity testID="bill-add-btn" onPress={() => setModal(true)} style={styles.iconBtn}>
          <Ionicons name="add" size={26} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {overdue.length > 0 && (
          <>
            <Text style={[typography.caption, { color: colors.danger, marginBottom: 8 }]}>OVERDUE</Text>
            <Card padded={false}>{overdue.map((b) => renderBill(b, true))}</Card>
          </>
        )}
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.lg, marginBottom: 8 }]}>UPCOMING</Text>
        {upcoming.length > 0 ? (
          <Card padded={false}>{upcoming.map((b) => renderBill(b))}</Card>
        ) : (
          <Empty icon="alarm-outline" title="No upcoming bills" subtitle="Tap + to add a recurring bill or one-time reminder." />
        )}
        {paid.length > 0 && (
          <>
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.lg, marginBottom: 8 }]}>PAID</Text>
            <Card padded={false}>{paid.map((b) => renderBill(b))}</Card>
          </>
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      <Modal visible={modal} transparent animationType="slide" onRequestClose={() => setModal(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.modalBg}>
            <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
              <Text style={[typography.h3, { color: colors.textMain, marginBottom: spacing.md }]}>New Bill</Text>
              <Input testID="bill-title-input" label="Title" value={title} onChangeText={setTitle} placeholder="Electricity, Rent, Netflix..." />
              <Input testID="bill-amount-input" label="Amount" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" />
              <Text style={[typography.bodySm, { color: colors.textMuted, marginBottom: 6 }]}>Due date</Text>
              <Input
                value={formatDate(date.toISOString())}
                onChangeText={() => {}}
                editable={false}
                rightIcon={
                  <TouchableOpacity onPress={() => { const d = new Date(date); d.setDate(d.getDate() + 1); setDate(d); }}>
                    <Ionicons name="add-circle-outline" size={22} color={colors.primary} />
                  </TouchableOpacity>
                }
                leftIcon={
                  <TouchableOpacity onPress={() => { const d = new Date(date); d.setDate(d.getDate() - 1); if (d >= new Date()) setDate(d); }}>
                    <Ionicons name="remove-circle-outline" size={22} color={colors.primary} />
                  </TouchableOpacity>
                }
              />
              <Text style={[typography.bodySm, { color: colors.textMuted, marginBottom: 6 }]}>Repeat</Text>
              <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.md }}>
                {REPEAT_OPTIONS.map((r) => (
                  <TouchableOpacity
                    key={r}
                    onPress={() => setRepeat(r)}
                    style={[styles.repChip, { backgroundColor: repeat === r ? colors.primary : colors.surfaceAlt }]}
                  >
                    <Text style={[typography.bodySm, { color: repeat === r ? colors.onPrimary : colors.textMain, fontWeight: "600", textTransform: "capitalize" }]}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <PrimaryButton title="Cancel" variant="secondary" onPress={() => { setModal(false); reset(); }} style={{ flex: 1 }} />
                <PrimaryButton testID="bill-save-btn" title="Save" onPress={save} style={{ flex: 1 }} />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  scroll: { padding: spacing.lg },
  billRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.lg, paddingBottom: spacing.xl },
  repChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 100 },
});
