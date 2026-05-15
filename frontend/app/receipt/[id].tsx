import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Share,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { useTheme } from "@/src/context/ThemeContext";
import { useAuth } from "@/src/context/AuthContext";
import { api, Receipt } from "@/src/lib/api";
import { formatAmount, formatDateLong } from "@/src/lib/format";
import { CATEGORY_COLORS, CATEGORY_ICONS, sharedShadow } from "@/src/lib/theme";

export default function ReceiptDetails() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const r = await api.getReceipt(id);
      setReceipt(r);
    } catch (e: any) {
      Alert.alert("Could not load", e?.message || "Receipt not found.");
      router.back();
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const currency = user?.currency || "INR";

  const onDelete = () => {
    const doDelete = async () => {
      if (!receipt) return;
      setDeleting(true);
      try {
        await api.deleteReceipt(receipt.id);
        router.back();
      } catch (e: any) {
        Alert.alert("Could not delete", e?.message || "Try again.");
      } finally {
        setDeleting(false);
      }
    };
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm("Delete this receipt? This cannot be undone.")) {
        doDelete();
      }
      return;
    }
    Alert.alert("Delete receipt?", "This action cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: doDelete },
    ]);
  };

  const onShare = async () => {
    if (!receipt) return;
    const message = [
      `Receipt: ${receipt.shopName}`,
      `Date: ${formatDateLong(receipt.receiptDate)}`,
      `Amount: ${formatAmount(receipt.amount, currency)}`,
      `Category: ${receipt.category}`,
      `Payment: ${receipt.paymentMode}`,
      receipt.notes ? `Notes: ${receipt.notes}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await Share.share({ message });
    } catch {}
  };

  const onExport = async () => {
    if (!receipt) return;
    const html = `
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            body { font-family: -apple-system, Helvetica, Arial; padding: 32px; color: #1A1D1A; }
            .header { display:flex; align-items:center; justify-content: space-between; border-bottom:1px solid #E2E2D9; padding-bottom: 16px; }
            h1 { font-size: 22px; margin: 0; color: #4A6C58; }
            .label { color:#8B958D; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
            .value { font-size: 16px; font-weight: 600; margin-top: 4px; }
            .row { display:flex; justify-content: space-between; padding: 14px 0; border-bottom: 1px solid #F0F0EB; }
            .total { font-size: 28px; font-weight: 800; color:#4A6C58; }
            img { max-width: 100%; border-radius: 12px; margin-top: 16px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Digital Receipt</h1>
            <span style="color:#8B958D">${new Date().toLocaleDateString()}</span>
          </div>
          <div style="margin-top: 24px;">
            <div class="label">Shop</div>
            <div class="value">${escapeHtml(receipt.shopName)}</div>
          </div>
          <div class="row"><span>Date</span><strong>${escapeHtml(formatDateLong(receipt.receiptDate))}</strong></div>
          <div class="row"><span>Category</span><strong>${escapeHtml(receipt.category)}</strong></div>
          <div class="row"><span>Payment</span><strong>${escapeHtml(receipt.paymentMode)}</strong></div>
          ${receipt.notes ? `<div class="row"><span>Notes</span><strong>${escapeHtml(receipt.notes)}</strong></div>` : ""}
          <div class="row" style="border:none;"><span>Amount</span><span class="total">${escapeHtml(formatAmount(receipt.amount, currency))}</span></div>
        </body>
      </html>
    `;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Share receipt PDF" });
      } else {
        Alert.alert("PDF saved", "Exported but sharing is not available on this device.");
      }
    } catch (e: any) {
      Alert.alert("Export failed", e?.message || "Try again.");
    }
  };

  if (loading || !receipt) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: theme.background }]} testID="receipt-detail-loading">
        <ActivityIndicator color={theme.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]} edges={["top"]} testID="receipt-detail-screen">
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.back()} testID="receipt-detail-back">
          <Ionicons name="chevron-back" size={26} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
          {receipt.shopName}
        </Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {receipt.receiptImage ? (
          <Image source={{ uri: receipt.receiptImage }} style={styles.image} />
        ) : (
          <View style={[styles.imagePlaceholder, { backgroundColor: theme.muted, borderColor: theme.border }]}>
            <Ionicons
              name={(CATEGORY_ICONS[receipt.category] || "receipt-outline") as any}
              size={48}
              color={CATEGORY_COLORS[receipt.category] || theme.primary}
            />
            <Text style={{ color: theme.textSubtle, marginTop: 8 }}>No image attached</Text>
          </View>
        )}

        <View style={[styles.amountCard, { backgroundColor: theme.primary }, sharedShadow.medium]}>
          <Text style={{ color: theme.primaryForeground, opacity: 0.85, fontSize: 12 }}>Amount</Text>
          <Text style={{ color: theme.primaryForeground, fontSize: 32, fontWeight: "800" }} testID="detail-amount">
            {formatAmount(receipt.amount, currency)}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, sharedShadow.soft]}>
          <DetailRow theme={theme} icon="calendar-outline" label="Date" value={formatDateLong(receipt.receiptDate)} />
          <Divider theme={theme} />
          <DetailRow
            theme={theme}
            icon={(CATEGORY_ICONS[receipt.category] || "pricetag-outline") as any}
            label="Category"
            value={receipt.category}
            tint={CATEGORY_COLORS[receipt.category]}
          />
          <Divider theme={theme} />
          <DetailRow theme={theme} icon="card-outline" label="Payment" value={receipt.paymentMode} />
          {receipt.notes ? (
            <>
              <Divider theme={theme} />
              <DetailRow theme={theme} icon="document-text-outline" label="Notes" value={receipt.notes} />
            </>
          ) : null}
        </View>

        {/* Action buttons */}
        <View style={styles.actionRow}>
          <ActionBtn
            theme={theme}
            icon="share-outline"
            label="Share"
            onPress={onShare}
            testID="detail-share-btn"
          />
          <ActionBtn
            theme={theme}
            icon="download-outline"
            label="Export PDF"
            onPress={onExport}
            testID="detail-export-btn"
          />
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          testID="detail-delete-btn"
          style={[styles.deleteBtn, { borderColor: theme.destructive }]}
          onPress={onDelete}
          disabled={deleting}
        >
          {deleting ? (
            <ActivityIndicator color={theme.destructive} />
          ) : (
            <>
              <Ionicons name="trash-outline" size={18} color={theme.destructive} />
              <Text style={{ color: theme.destructive, fontWeight: "700" }}>Delete receipt</Text>
            </>
          )}
        </TouchableOpacity>
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({
  theme,
  icon,
  label,
  value,
  tint,
}: {
  theme: any;
  icon: any;
  label: string;
  value: string;
  tint?: string;
}) {
  return (
    <View style={styles.detailRow}>
      <View style={[styles.detailIcon, { backgroundColor: theme.muted }]}>
        <Ionicons name={icon} size={16} color={tint || theme.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.textSubtle, fontSize: 12, fontWeight: "600" }}>{label}</Text>
        <Text style={{ color: theme.text, fontSize: 14.5, fontWeight: "600", marginTop: 2 }}>{value}</Text>
      </View>
    </View>
  );
}

function Divider({ theme }: { theme: any }) {
  return <View style={{ height: 1, backgroundColor: theme.border, marginVertical: 4 }} />;
}

function ActionBtn({
  theme,
  icon,
  label,
  onPress,
  testID,
}: {
  theme: any;
  icon: any;
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      style={[styles.actionBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <Ionicons name={icon} size={18} color={theme.primary} />
      <Text style={{ color: theme.text, fontWeight: "700" }}>{label}</Text>
    </TouchableOpacity>
  );
}

function escapeHtml(s: string) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 4,
  },
  title: { flex: 1, textAlign: "center", fontSize: 17, fontWeight: "800", paddingHorizontal: 8 },
  scroll: { padding: 16, paddingBottom: 30, gap: 14 },
  image: { width: "100%", height: 240, borderRadius: 18 },
  imagePlaceholder: {
    height: 180,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  amountCard: { borderRadius: 18, padding: 18 },
  card: { borderRadius: 18, padding: 8, borderWidth: 1 },
  detailRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 12, gap: 12 },
  detailIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  actionRow: { flexDirection: "row", gap: 12 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
});
