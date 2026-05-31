import React from "react";
import { View, TouchableOpacity, Text, StyleSheet, Platform } from "react-native";
import { Tabs, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/src/contexts/ThemeContext";
import { typography } from "@/src/theme";

type TabDef = { name: string; route: string; icon: keyof typeof Ionicons.glyphMap; label: string };

const TABS_LEFT: TabDef[] = [
  { name: "index", route: "/(tabs)", icon: "home-outline", label: "Home" },
  { name: "transactions", route: "/(tabs)/transactions", icon: "list-outline", label: "Transactions" },
];
const TABS_RIGHT: TabDef[] = [
  { name: "reports", route: "/(tabs)/reports", icon: "bar-chart-outline", label: "Reports" },
  { name: "settings", route: "/(tabs)/settings", icon: "person-outline", label: "Profile" },
];

function CustomTabBar({ state, navigation }: any) {
  const { colors, shadowMedium } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const renderTab = (tab: TabDef, idx: number, offset: number) => {
    const stateIndex = state.routes.findIndex((r: any) => r.name === tab.name);
    const focused = state.index === stateIndex;
    return (
      <TouchableOpacity
        key={tab.name}
        testID={`tab-${tab.name}`}
        style={styles.tabBtn}
        onPress={() => {
          if (stateIndex >= 0) navigation.navigate(state.routes[stateIndex].name);
        }}
      >
        <Ionicons name={tab.icon} size={22} color={focused ? colors.primary : colors.textMuted} />
        <Text
          style={[
            typography.caption,
            { color: focused ? colors.primary : colors.textMuted, marginTop: 4, textTransform: "none", letterSpacing: 0 },
          ]}
        >
          {tab.label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.bar,
        shadowMedium,
        { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 10), borderTopColor: colors.border },
      ]}
    >
      <View style={styles.row}>
        {TABS_LEFT.map((t, i) => renderTab(t, i, 0))}
        <View style={styles.fabSpacer} />
        {TABS_RIGHT.map((t, i) => renderTab(t, i, 2))}
      </View>
      <TouchableOpacity
        testID="tab-add-fab"
        onPress={() => router.push("/transaction/new")}
        style={[styles.fab, { backgroundColor: colors.primary, top: -28 }]}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={30} color={colors.onPrimary} />
      </TouchableOpacity>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="transactions" />
      <Tabs.Screen name="reports" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingTop: 10,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: Platform.OS === "android" ? 0 : 0,
  },
  row: { flexDirection: "row", alignItems: "center" },
  tabBtn: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  fabSpacer: { width: 64 },
  fab: {
    position: "absolute",
    alignSelf: "center",
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
});
