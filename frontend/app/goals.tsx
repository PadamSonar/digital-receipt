import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/contexts/ThemeContext";
import { useData, SavingGoal } from "@/src/contexts/DataContext";
import { formatCurrency, formatDate } from "@/src/utils/format";
import Card from "@/src/components/Card";
import Input from "@/src/components/Input";
import PrimaryButton from "@/src/components/PrimaryButton";
import ProgressBar from "@/src/components/ProgressBar";
import Empty from "@/src/components/Empty";
import { spacing, typography } from "@/src/theme";

export default function GoalsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { goals, settings, addGoal, deleteGoal, addToGoal } = useData();
  const [modal, setModal] = useState(false);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [current, setCurrent] = useState("");
  const [date, setDate] = useState(() => { const d = new Date(); d.setMonth(d.getMonth() + 3); return d; });

  const [addModal, setAddModal] = useState<SavingGoal | null>(null);
  const [addAmount, setAddAmount] = useState("");

  const sym = settings.currencySymbol;

  const save = async () => {
    const t = parseFloat(target);
    const c = parseFloat(current || "0");
    if (!title.trim() || !t || t <= 0) { Alert.alert("Invalid", "Title and positive target required"); return; }
    await addGoal({ title: title.trim(), targetAmount: t, currentAmount: c, targetDate: date.toISOString() });
    setModal(false); setTitle(""); setTarget(""); setCurrent("");
  };

  const submitAdd = async () => {
    if (!addModal) return;
    const a = parseFloat(addAmount);
    if (!a || a <= 0) { Alert.alert("Invalid", "Enter positive amount"); return; }
    await addToGoal(addModal.id, a);
    setAddModal(null); setAddAmount("");
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top"]}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={26} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={[typography.h3, { color: colors.textMain }]}>Savings Goals</Text>
        <TouchableOpacity testID="goal-add-btn" onPress={() => setModal(true)} style={styles.iconBtn}>
          <Ionicons name="add" size={26} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {goals.length === 0 ? (
          <Empty icon="trophy-outline" title="No goals yet" subtitle="Set a goal — saving for a trip, gadget, or rainy day." />
        ) : (
          goals.map((g) => {
            const prog = g.targetAmount ? g.currentAmount / g.targetAmount : 0;
            return (
              <Card key={g.id} style={{ marginBottom: 12 }}>
                <View style={styles.rowBetween}>
                  <Text style={[typography.h3, { color: colors.textMain }]}>{g.title}</Text>
                  <TouchableOpacity
                    onPress={() => Alert.alert("Delete goal?", "", [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: () => deleteGoal(g.id) }])}
                  >
                    <Ionicons name="trash-outline" size={20} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
                <Text style={[typography.bodySm, { color: colors.textMuted, marginTop: 4 }]}>By {formatDate(g.targetDate)}</Text>
                <View style={{ marginTop: spacing.md }}>
                  <ProgressBar value={prog} color={colors.success} />
                </View>
                <View style={[styles.rowBetween, { marginTop: 10 }]}>
                  <Text style={[typography.body, { color: colors.textMain, fontWeight: "600" }]}>{formatCurrency(g.currentAmount, sym)} / {formatCurrency(g.targetAmount, sym)}</Text>
                  <Text style={[typography.bodySm, { color: colors.textMuted }]}>{(prog * 100).toFixed(0)}%</Text>
                </View>
                <Text style={[typography.bodySm, { color: colors.textMuted, marginTop: 4 }]}>
                  {formatCurrency(Math.max(0, g.targetAmount - g.currentAmount), sym)} to go
                </Text>
                <TouchableOpacity
                  testID={`goal-add-money-${g.id}`}
                  onPress={() => setAddModal(g)}
                  style={[styles.addBtn, { backgroundColor: colors.primarySoft }]}
                >
                  <Ionicons name="add-circle" size={18} color={colors.primary} />
                  <Text style={[typography.body, { color: colors.primary, fontWeight: "600" }]}>Add money</Text>
                </TouchableOpacity>
              </Card>
            );
          })
        )}
        <View style={{ height: 60 }} />
      </ScrollView>

      <Modal visible={modal} transparent animationType="slide">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.modalBg}>
            <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
              <Text style={[typography.h3, { color: colors.textMain, marginBottom: spacing.md }]}>New Goal</Text>
              <Input testID="goal-title-input" label="Goal name" value={title} onChangeText={setTitle} placeholder="New laptop, Trip to Goa..." />
              <Input testID="goal-target-input" label="Target amount" value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="0" />
              <Input label="Current saved (optional)" value={current} onChangeText={setCurrent} keyboardType="decimal-pad" placeholder="0" />
              <Text style={[typography.bodySm, { color: colors.textMuted, marginBottom: 6 }]}>Target date: {formatDate(date.toISOString())}</Text>
              <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.md }}>
                {[1, 3, 6, 12].map((mn) => (
                  <TouchableOpacity
                    key={mn}
                    onPress={() => { const d = new Date(); d.setMonth(d.getMonth() + mn); setDate(d); }}
                    style={[styles.repChip, { backgroundColor: colors.surfaceAlt }]}
                  >
                    <Text style={[typography.bodySm, { color: colors.textMain, fontWeight: "600" }]}>+{mn}m</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <PrimaryButton title="Cancel" variant="secondary" onPress={() => setModal(false)} style={{ flex: 1 }} />
                <PrimaryButton testID="goal-save-btn" title="Save" onPress={save} style={{ flex: 1 }} />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={!!addModal} transparent animationType="slide">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.modalBg}>
            <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
              <Text style={[typography.h3, { color: colors.textMain, marginBottom: spacing.md }]}>Add to {addModal?.title}</Text>
              <Input testID="goal-add-amount-input" label="Amount" value={addAmount} onChangeText={setAddAmount} keyboardType="decimal-pad" placeholder="0" />
              <View style={{ flexDirection: "row", gap: 8 }}>
                <PrimaryButton title="Cancel" variant="secondary" onPress={() => { setAddModal(null); setAddAmount(""); }} style={{ flex: 1 }} />
                <PrimaryButton testID="goal-add-submit-btn" title="Add" onPress={submitAdd} style={{ flex: 1 }} />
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
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, padding: 12, borderRadius: 12, alignSelf: "flex-start", marginTop: spacing.md },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.lg, paddingBottom: spacing.xl },
  repChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 100 },
});
