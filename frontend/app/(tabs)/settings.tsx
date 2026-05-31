import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, Share, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/contexts/ThemeContext";
import { useAuth } from "@/src/contexts/AuthContext";
import { useData } from "@/src/contexts/DataContext";
import { CURRENCIES } from "@/src/constants/categories";
import Card from "@/src/components/Card";
import Input from "@/src/components/Input";
import PrimaryButton from "@/src/components/PrimaryButton";
import { spacing, typography, radii } from "@/src/theme";

export default function Settings() {
  const { colors, pref, setPref } = useTheme();
  const { user, logout, updateProfile } = useAuth();
  const { settings, updateSettings, transactions, resetAll, seedDemo } = useData();
  const router = useRouter();

  const [editName, setEditName] = useState(false);
  const [nameVal, setNameVal] = useState(user?.name || "");
  const [showCurrency, setShowCurrency] = useState(false);
  const [pinModal, setPinModal] = useState(false);
  const [pinInput, setPinInput] = useState("");

  const exportCSV = async () => {
    if (transactions.length === 0) {
      Alert.alert("No data", "There are no transactions to export.");
      return;
    }
    const header = "Date,Type,Amount,Category,Payment Mode,Note";
    const rows = transactions.map(
      (t) => `${t.date.slice(0, 10)},${t.type},${t.amount},${t.category},${t.paymentMode},"${(t.note || "").replace(/"/g, '""')}"`,
    );
    const csv = [header, ...rows].join("\n");
    try {
      await Share.share({ message: csv, title: "MoneyCare Transactions" });
    } catch {
      Alert.alert("Share failed", "Could not export your data.");
    }
  };

  const confirmReset = () => {
    Alert.alert("Delete all data?", "This will permanently remove every transaction, budget, bill and goal.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete all", style: "destructive", onPress: () => resetAll() },
    ]);
  };

  const savePin = async () => {
    if (pinInput.length !== 4 || !/^\d{4}$/.test(pinInput)) {
      Alert.alert("Invalid PIN", "PIN must be exactly 4 digits.");
      return;
    }
    await updateSettings({ pinEnabled: true, pin: pinInput });
    setPinInput("");
    setPinModal(false);
    Alert.alert("PIN set", "App lock is enabled.");
  };

  const removePin = async () => {
    await updateSettings({ pinEnabled: false, pin: undefined });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[typography.h2, { color: colors.textMain, marginBottom: spacing.lg }]}>Profile</Text>

        <Card style={{ alignItems: "center" }}>
          <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
            <Text style={[typography.h1, { color: colors.primary }]}>{(user?.name || "U").charAt(0).toUpperCase()}</Text>
          </View>
          {editName ? (
            <View style={{ width: "100%", marginTop: spacing.md }}>
              <Input value={nameVal} onChangeText={setNameVal} testID="profile-name-input" />
              <View style={{ flexDirection: "row", gap: 8 }}>
                <PrimaryButton
                  title="Save"
                  onPress={async () => {
                    if (nameVal.trim()) await updateProfile({ name: nameVal.trim() });
                    setEditName(false);
                  }}
                  style={{ flex: 1 }}
                />
                <PrimaryButton title="Cancel" variant="secondary" onPress={() => setEditName(false)} style={{ flex: 1 }} />
              </View>
            </View>
          ) : (
            <>
              <Text style={[typography.h3, { color: colors.textMain, marginTop: 12 }]}>{user?.name}</Text>
              <Text style={[typography.bodySm, { color: colors.textMuted }]}>{user?.email}</Text>
              <TouchableOpacity onPress={() => { setNameVal(user?.name || ""); setEditName(true); }} style={{ marginTop: 8 }}>
                <Text style={[typography.bodySm, { color: colors.primary, fontWeight: "600" }]}>Edit name</Text>
              </TouchableOpacity>
            </>
          )}
        </Card>

        <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.lg, marginBottom: 8 }]}>PREFERENCES</Text>
        <Card padded={false}>
          <Row testID="row-currency" icon="cash-outline" label="Currency" value={`${settings.currencySymbol} ${settings.currency}`} onPress={() => setShowCurrency(true)} />
          <Sep />
          <Row icon="moon-outline" label="Theme" value={pref === "system" ? "System" : pref === "dark" ? "Dark" : "Light"} onPress={() => {
            const opts: { label: string; value: any }[] = [
              { label: "Light", value: "light" }, { label: "Dark", value: "dark" }, { label: "System", value: "system" },
            ];
            Alert.alert("Theme", "Choose your appearance", [
              ...opts.map((o) => ({ text: o.label, onPress: () => setPref(o.value) })),
              { text: "Cancel", style: "cancel" as const },
            ]);
          }} />
        </Card>

        <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.lg, marginBottom: 8 }]}>FINANCE</Text>
        <Card padded={false}>
          <Row icon="wallet-outline" label="Budgets" onPress={() => router.push("/budget")} />
          <Sep />
          <Row icon="alarm-outline" label="Bills & Reminders" onPress={() => router.push("/bills")} />
          <Sep />
          <Row icon="trophy-outline" label="Savings Goals" onPress={() => router.push("/goals")} />
        </Card>

        <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.lg, marginBottom: 8 }]}>SECURITY & DATA</Text>
        <Card padded={false}>
          <Row
            testID="row-pin"
            icon="lock-closed-outline"
            label="App Lock (PIN)"
            value={settings.pinEnabled ? "Enabled" : "Off"}
            onPress={() => {
              if (settings.pinEnabled) {
                Alert.alert("App Lock", "Disable PIN?", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Disable", style: "destructive", onPress: removePin },
                ]);
              } else {
                setPinModal(true);
              }
            }}
          />
          <Sep />
          <Row icon="download-outline" label="Export data (CSV)" onPress={exportCSV} />
          <Sep />
          <Row icon="sparkles-outline" label="Reset demo data" onPress={() => seedDemo()} />
          <Sep />
          <Row icon="trash-outline" label="Delete all data" onPress={confirmReset} danger />
        </Card>

        <View style={{ marginTop: spacing.lg }}>
          <PrimaryButton
            testID="logout-btn"
            title="Log out"
            variant="secondary"
            onPress={() => {
              Alert.alert("Log out?", "You can sign in again any time.", [
                { text: "Cancel", style: "cancel" },
                { text: "Log out", style: "destructive", onPress: async () => { await logout(); router.replace("/auth/login"); } },
              ]);
            }}
          />
        </View>
        <Text style={[typography.bodySm, { color: colors.textMuted, textAlign: "center", marginTop: spacing.lg }]}>MoneyCare v1.0</Text>
        <View style={{ height: 120 }} />
      </ScrollView>

      <Modal visible={showCurrency} animationType="slide" transparent>
        <View style={[styles.modalBg]}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
            <Text style={[typography.h3, { color: colors.textMain, marginBottom: spacing.md }]}>Choose currency</Text>
            <ScrollView style={{ maxHeight: 360 }}>
              {CURRENCIES.map((c) => (
                <TouchableOpacity
                  key={c.code}
                  style={[styles.curRow, { borderBottomColor: colors.border }]}
                  onPress={async () => {
                    await updateSettings({ currency: c.code, currencySymbol: c.symbol });
                    setShowCurrency(false);
                  }}
                >
                  <Text style={[typography.body, { color: colors.textMain }]}>{c.symbol} {c.label}</Text>
                  {settings.currency === c.code && <Ionicons name="checkmark" size={20} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <PrimaryButton title="Close" variant="secondary" onPress={() => setShowCurrency(false)} style={{ marginTop: spacing.md }} />
          </View>
        </View>
      </Modal>

      <Modal visible={pinModal} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
            <Text style={[typography.h3, { color: colors.textMain }]}>Set 4-digit PIN</Text>
            <Text style={[typography.bodySm, { color: colors.textMuted, marginTop: 4, marginBottom: spacing.md }]}>
              You'll use this PIN to unlock the app.
            </Text>
            <Input
              testID="pin-set-input"
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              value={pinInput}
              onChangeText={setPinInput}
              placeholder="••••"
              style={{ fontSize: 24, textAlign: "center", letterSpacing: 12 }}
            />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <PrimaryButton title="Cancel" variant="secondary" onPress={() => { setPinModal(false); setPinInput(""); }} style={{ flex: 1 }} />
              <PrimaryButton testID="pin-save-btn" title="Save" onPress={savePin} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Row({ icon, label, value, onPress, danger, testID }: { icon: any; label: string; value?: string; onPress: () => void; danger?: boolean; testID?: string }) {
  const { colors } = useTheme();
  const color = danger ? colors.danger : colors.textMain;
  return (
    <TouchableOpacity testID={testID} onPress={onPress} style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: danger ? colors.dangerBg : colors.surfaceAlt }]}>
        <Ionicons name={icon} size={18} color={danger ? colors.danger : colors.textMain} />
      </View>
      <Text style={[typography.body, { color, flex: 1 }]}>{label}</Text>
      {value ? <Text style={[typography.bodySm, { color: colors.textMuted, marginRight: 6 }]}>{value}</Text> : null}
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

function Sep() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.border, marginLeft: 58 }} />;
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.lg },
  avatar: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  rowIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.lg, paddingBottom: spacing.xl },
  curRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1 },
});
