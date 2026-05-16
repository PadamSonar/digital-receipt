import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
  Modal,
  Pressable,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTheme } from "@/src/context/ThemeContext";
import { useAuth } from "@/src/context/AuthContext";
import { CATEGORIES, CURRENCIES, sharedShadow } from "@/src/lib/theme";
import { api } from "@/src/lib/api";

export default function Settings() {
  const { theme, mode, setMode } = useTheme();
  const { user, logout, setUserLocal } = useAuth();
  const router = useRouter();

  const [openCurrency, setOpenCurrency] = useState(false);
  const [openCategory, setOpenCategory] = useState(false);
  const [openLogoutConfirm, setOpenLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const onSelectCurrency = async (code: string) => {
    setOpenCurrency(false);
    if (!user) return;
    try {
      const u = await api.updateMe({ currency: code });
      setUserLocal(u);
    } catch (e: any) {
      Alert.alert("Could not update", e?.message || "Try again");
    }
  };

  const onSelectCategory = async (cat: string) => {
    setOpenCategory(false);
    if (!user) return;
    try {
      const u = await api.updateMe({ defaultCategory: cat });
      setUserLocal(u);
    } catch (e: any) {
      Alert.alert("Could not update", e?.message || "Try again");
    }
  };

  const onLogout = () => {
    setOpenLogoutConfirm(true);
  };

  const doLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      setOpenLogoutConfirm(false);
      router.replace("/(auth)/login");
    } catch (e: any) {
      Alert.alert("Could not log out", e?.message || "Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  const currentCurrency =
    CURRENCIES.find((c) => c.code === (user?.currency || "INR")) || CURRENCIES[0];

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]} edges={["top"]} testID="settings-screen">
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: theme.text }]}>Settings</Text>

        {/* Profile card */}
        <View
          style={[
            styles.profileCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
            sharedShadow.soft,
          ]}
          testID="settings-profile-card"
        >
          <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
            <Text style={{ color: theme.primaryForeground, fontWeight: "800", fontSize: 18 }}>
              {(user?.fullName || "U").slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
              {user?.fullName || "Guest"}
            </Text>
            <Text style={[styles.email, { color: theme.textSubtle }]} numberOfLines={1}>
              {user?.email || ""}
            </Text>
          </View>
        </View>

        {/* Preferences */}
        <SectionTitle theme={theme}>Preferences</SectionTitle>

        <SettingRow
          theme={theme}
          icon="cash-outline"
          label="Currency"
          value={`${currentCurrency.symbol}  ${currentCurrency.code}`}
          onPress={() => setOpenCurrency(true)}
          testID="settings-currency-row"
        />
        <SettingRow
          theme={theme}
          icon="pricetag-outline"
          label="Default category"
          value={user?.defaultCategory || "Other"}
          onPress={() => setOpenCategory(true)}
          testID="settings-default-cat-row"
        />
        <View
          style={[
            styles.row,
            { backgroundColor: theme.surface, borderColor: theme.border },
            sharedShadow.soft,
          ]}
          testID="settings-theme-row"
        >
          <View style={[styles.rowIcon, { backgroundColor: theme.muted }]}>
            <Ionicons name={mode === "dark" ? "moon-outline" : "sunny-outline"} size={18} color={theme.primary} />
          </View>
          <Text style={[styles.rowLabel, { color: theme.text }]}>Dark mode</Text>
          <Switch
            value={mode === "dark"}
            onValueChange={(v) => setMode(v ? "dark" : "light")}
            thumbColor={mode === "dark" ? theme.primary : "#fff"}
            trackColor={{ true: theme.primary + "55", false: theme.border }}
            testID="settings-theme-switch"
          />
        </View>

        {/* About */}
        <SectionTitle theme={theme}>About</SectionTitle>
        <SettingRow
          theme={theme}
          icon="information-circle-outline"
          label="About app"
          value="v1.0"
          onPress={() =>
            Alert.alert(
              "Digital Receipt",
              "Smart Expense Tracking.\n\nCapture, organize, and track your receipts in one place.\n\nVersion 1.0"
            )
          }
          testID="settings-about-row"
        />

        {/* Account */}
        <SectionTitle theme={theme}>Account</SectionTitle>
        <TouchableOpacity
          activeOpacity={0.85}
          style={[
            styles.row,
            { backgroundColor: theme.surface, borderColor: theme.destructive + "44" },
            sharedShadow.soft,
          ]}
          onPress={onLogout}
          testID="settings-logout-btn"
        >
          <View style={[styles.rowIcon, { backgroundColor: theme.destructive + "22" }]}>
            <Ionicons name="log-out-outline" size={18} color={theme.destructive} />
          </View>
          <Text style={[styles.rowLabel, { color: theme.destructive }]}>Log out</Text>
          <Ionicons name="chevron-forward" size={18} color={theme.destructive} />
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Currency modal */}
      <PickerModal
        visible={openCurrency}
        onClose={() => setOpenCurrency(false)}
        title="Select currency"
        theme={theme}
      >
        {CURRENCIES.map((c) => (
          <TouchableOpacity
            key={c.code}
            style={[styles.modalItem, { borderBottomColor: theme.border }]}
            onPress={() => onSelectCurrency(c.code)}
            testID={`settings-currency-opt-${c.code}`}
          >
            <Text style={{ color: theme.text, fontSize: 15, fontWeight: "600" }}>
              {c.symbol}  {c.label}
            </Text>
            {user?.currency === c.code ? (
              <Ionicons name="checkmark" size={18} color={theme.primary} />
            ) : null}
          </TouchableOpacity>
        ))}
      </PickerModal>

      {/* Default category modal */}
      <PickerModal
        visible={openCategory}
        onClose={() => setOpenCategory(false)}
        title="Default category"
        theme={theme}
      >
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.modalItem, { borderBottomColor: theme.border }]}
            onPress={() => onSelectCategory(c)}
            testID={`settings-defcat-opt-${c}`}
          >
            <Text style={{ color: theme.text, fontSize: 15, fontWeight: "600" }}>{c}</Text>
            {user?.defaultCategory === c ? (
              <Ionicons name="checkmark" size={18} color={theme.primary} />
            ) : null}
          </TouchableOpacity>
        ))}
      </PickerModal>

      {/* Logout confirmation modal */}
      <Modal
        visible={openLogoutConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setOpenLogoutConfirm(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => !loggingOut && setOpenLogoutConfirm(false)}
        >
          <Pressable
            style={[styles.confirmCard, { backgroundColor: theme.surface }]}
            onPress={() => {}}
          >
            <View style={[styles.confirmIcon, { backgroundColor: theme.destructive + "22" }]}>
              <Ionicons name="log-out-outline" size={26} color={theme.destructive} />
            </View>
            <Text style={[styles.confirmTitle, { color: theme.text }]}>Log out?</Text>
            <Text style={[styles.confirmBody, { color: theme.textSubtle }]}>
              You can log back in any time with your email and password.
            </Text>
            <View style={styles.confirmRow}>
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: theme.muted }]}
                onPress={() => setOpenLogoutConfirm(false)}
                disabled={loggingOut}
                testID="logout-cancel-btn"
                activeOpacity={0.85}
              >
                <Text style={{ color: theme.text, fontWeight: "700" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: theme.destructive, opacity: loggingOut ? 0.7 : 1 }]}
                onPress={doLogout}
                disabled={loggingOut}
                testID="logout-confirm-btn"
                activeOpacity={0.85}
              >
                <Text style={{ color: theme.destructiveForeground, fontWeight: "700" }}>
                  {loggingOut ? "Logging out..." : "Log out"}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function SectionTitle({ children, theme }: { children: React.ReactNode; theme: any }) {
  return (
    <Text style={{ color: theme.textSubtle, fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginTop: 18, marginBottom: 8, marginLeft: 4 }}>
      {children}
    </Text>
  );
}

function SettingRow({
  theme,
  icon,
  label,
  value,
  onPress,
  testID,
}: {
  theme: any;
  icon: any;
  label: string;
  value?: string;
  onPress?: () => void;
  testID?: string;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[
        styles.row,
        { backgroundColor: theme.surface, borderColor: theme.border },
        sharedShadow.soft,
      ]}
      onPress={onPress}
      testID={testID}
    >
      <View style={[styles.rowIcon, { backgroundColor: theme.muted }]}>
        <Ionicons name={icon} size={18} color={theme.primary} />
      </View>
      <Text style={[styles.rowLabel, { color: theme.text }]}>{label}</Text>
      {value ? <Text style={[styles.rowValue, { color: theme.textSubtle }]}>{value}</Text> : null}
      <Ionicons name="chevron-forward" size={18} color={theme.textSubtle} />
    </TouchableOpacity>
  );
}

function PickerModal({
  visible,
  onClose,
  title,
  children,
  theme,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  theme: any;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.surface }]}
          onPress={() => {}}
        >
          <View style={styles.handle} />
          <Text style={{ color: theme.text, fontWeight: "800", fontSize: 16, marginVertical: 12, textAlign: "center" }}>
            {title}
          </Text>
          <ScrollView style={{ maxHeight: 380 }}>{children}</ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 140 },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5, marginBottom: 16, paddingHorizontal: 4 },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 16, fontWeight: "800" },
  email: { fontSize: 13, marginTop: 2 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    marginBottom: 10,
  },
  rowIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, fontSize: 14.5, fontWeight: "600" },
  rowValue: { fontSize: 13, fontWeight: "600" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", paddingHorizontal: 24 },
  sheetBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    paddingBottom: 32,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E2E2D9",
  },
  modalItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  confirmCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
  },
  confirmIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  confirmTitle: { fontSize: 18, fontWeight: "800" },
  confirmBody: { fontSize: 13, textAlign: "center", marginTop: 6, lineHeight: 20 },
  confirmRow: { flexDirection: "row", gap: 10, marginTop: 22, width: "100%" },
  confirmBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});
