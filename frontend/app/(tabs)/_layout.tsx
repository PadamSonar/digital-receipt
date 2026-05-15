import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/src/context/ThemeContext";

const TABS = [
  { name: "dashboard", title: "Dashboard", icon: "grid-outline", iconActive: "grid" },
  { name: "receipts", title: "Receipts", icon: "receipt-outline", iconActive: "receipt" },
  { name: "add", title: "Add", icon: "add", iconActive: "add" },
  { name: "analytics", title: "Analytics", icon: "bar-chart-outline", iconActive: "bar-chart" },
  { name: "settings", title: "Settings", icon: "settings-outline", iconActive: "settings" },
];

function CustomTabBar({ state, navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8);

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          paddingBottom: bottomPad,
          height: 64 + bottomPad,
        },
      ]}
      testID="bottom-tab-bar"
    >
      {state.routes.map((route: any, idx: number) => {
        const focused = state.index === idx;
        const meta = TABS.find((t) => t.name === route.name);
        if (!meta) return null;

        const onPress = () => {
          const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        if (meta.name === "add") {
          return (
            <TouchableOpacity
              key={route.key}
              testID="tab-add-fab"
              style={styles.fabWrap}
              onPress={onPress}
              activeOpacity={0.85}
            >
              <View
                style={[
                  styles.fab,
                  {
                    backgroundColor: theme.primary,
                    borderColor: theme.background,
                    shadowColor: theme.primary,
                  },
                ]}
              >
                <Ionicons name="add" size={30} color={theme.primaryForeground} />
              </View>
            </TouchableOpacity>
          );
        }

        return (
          <TouchableOpacity
            key={route.key}
            testID={`tab-${meta.name}`}
            style={styles.tabBtn}
            onPress={onPress}
            activeOpacity={0.7}
          >
            <Ionicons
              name={(focused ? meta.iconActive : meta.icon) as any}
              size={22}
              color={focused ? theme.primary : theme.mutedForeground}
            />
            <Text
              style={[
                styles.tabLabel,
                { color: focused ? theme.primary : theme.mutedForeground, fontWeight: focused ? "700" : "500" },
              ]}
            >
              {meta.title}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="dashboard" />
      <Tabs.Screen name="receipts" />
      <Tabs.Screen name="add" />
      <Tabs.Screen name="analytics" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 4,
  },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    gap: 3,
  },
  tabLabel: { fontSize: 11 },
  fabWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -28,
    borderWidth: 4,
    ...Platform.select({
      ios: { shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
      android: { elevation: 8 },
    }),
  },
});
