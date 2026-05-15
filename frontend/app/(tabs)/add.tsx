import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { useTheme } from "@/src/context/ThemeContext";
import { useAuth } from "@/src/context/AuthContext";
import { api } from "@/src/lib/api";
import {
  CATEGORIES,
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  PAYMENT_MODES,
  sharedShadow,
} from "@/src/lib/theme";
import { formatDateShort } from "@/src/lib/format";

type Step = "capture" | "details";

export default function AddReceipt() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState<Step>("capture");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showCatPicker, setShowCatPicker] = useState(false);
  const [showPayPicker, setShowPayPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Form
  const [shopName, setShopName] = useState("");
  const [receiptDate, setReceiptDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string>(user?.defaultCategory || "Other");
  const [paymentMode, setPaymentMode] = useState<string>("Cash");
  const [notes, setNotes] = useState("");

  const reset = () => {
    setStep("capture");
    setImageUri(null);
    setImageBase64(null);
    setShopName("");
    setReceiptDate(new Date().toISOString().slice(0, 10));
    setAmount("");
    setCategory(user?.defaultCategory || "Other");
    setPaymentMode("Cash");
    setNotes("");
  };

  const handlePermissionDenied = (kind: "camera" | "gallery", canAskAgain: boolean) => {
    Alert.alert(
      kind === "camera" ? "Camera permission needed" : "Photo library permission needed",
      kind === "camera"
        ? "We need camera access to scan your receipts."
        : "We need access to your photos to pick a receipt.",
      canAskAgain
        ? [{ text: "Cancel", style: "cancel" }]
        : [
            { text: "Cancel", style: "cancel" },
            { text: "Open Settings", onPress: () => Linking.openSettings() },
          ]
    );
  };

  const pickFromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== "granted") {
      handlePermissionDenied("camera", perm.canAskAgain ?? true);
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"] as any,
      quality: 0.7,
      base64: true,
      allowsEditing: false,
    });
    await handleImageResult(res);
  };

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== "granted") {
      handlePermissionDenied("gallery", perm.canAskAgain ?? true);
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"] as any,
      quality: 0.7,
      base64: true,
      allowsEditing: false,
    });
    await handleImageResult(res);
  };

  const handleImageResult = async (res: ImagePicker.ImagePickerResult) => {
    if (res.canceled || !res.assets || res.assets.length === 0) return;
    const asset = res.assets[0];
    setImageUri(asset.uri);
    setImageBase64(asset.base64 || null);
    setStep("details");
    // start OCR in background
    if (asset.base64) {
      await runOcr(asset.base64);
    }
  };

  const skipPhoto = () => {
    setImageUri(null);
    setImageBase64(null);
    setStep("details");
  };

  const runOcr = async (b64: string) => {
    setScanning(true);
    try {
      const data = await api.ocrReceipt(b64);
      if (data.shopName) setShopName(data.shopName);
      if (data.receiptDate) setReceiptDate(data.receiptDate);
      if (data.amount > 0) setAmount(String(data.amount));
      if (data.category) setCategory(data.category);
      if (data.paymentMode) setPaymentMode(data.paymentMode);
      if (data.notes) setNotes(data.notes);
    } catch (e: any) {
      Alert.alert("OCR failed", e?.message || "Couldn't read the receipt. You can enter the details manually.");
    } finally {
      setScanning(false);
    }
  };

  const save = async () => {
    if (!shopName.trim()) {
      Alert.alert("Missing info", "Please enter a shop or vendor name.");
      return;
    }
    const amt = parseFloat(amount.replace(",", "."));
    if (isNaN(amt) || amt <= 0) {
      Alert.alert("Invalid amount", "Please enter a valid amount greater than 0.");
      return;
    }
    setSaving(true);
    try {
      await api.createReceipt({
        receiptImage: imageUri || null,
        shopName: shopName.trim(),
        receiptDate,
        amount: amt,
        category,
        paymentMode,
        notes: notes.trim(),
      });
      Alert.alert("Saved!", "Your receipt has been added.", [
        {
          text: "OK",
          onPress: () => {
            reset();
            router.push("/(tabs)/receipts");
          },
        },
      ]);
    } catch (e: any) {
      Alert.alert("Could not save", e?.message || "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (step === "capture") {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]} testID="add-screen-capture">
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <Text style={[styles.title, { color: theme.text }]}>Add Receipt</Text>
          <Text style={[styles.subtitle, { color: theme.textSubtle }]}>
            Snap a photo or pick from gallery. We&apos;ll auto-fill the details.
          </Text>
        </View>

        <View style={styles.captureWrap}>
          <View
            style={[
              styles.captureCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
              sharedShadow.medium,
            ]}
          >
            <View style={[styles.captureIcon, { backgroundColor: theme.muted }]}>
              <Ionicons name="receipt-outline" size={42} color={theme.primary} />
            </View>
            <Text style={[styles.captureTitle, { color: theme.text }]}>Capture your receipt</Text>
            <Text style={[styles.captureBody, { color: theme.textSubtle }]}>
              Make sure the receipt is well-lit and all text is visible.
            </Text>

            <TouchableOpacity
              style={[styles.bigBtn, { backgroundColor: theme.primary }]}
              onPress={pickFromCamera}
              testID="add-camera-btn"
              activeOpacity={0.9}
            >
              <Ionicons name="camera-outline" size={20} color={theme.primaryForeground} />
              <Text style={[styles.bigBtnText, { color: theme.primaryForeground }]}>
                Scan with Camera
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.bigBtnSecondary, { borderColor: theme.border, backgroundColor: theme.surface }]}
              onPress={pickFromGallery}
              testID="add-gallery-btn"
              activeOpacity={0.85}
            >
              <Ionicons name="images-outline" size={20} color={theme.text} />
              <Text style={[styles.bigBtnText, { color: theme.text }]}>
                Pick from Gallery
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={skipPhoto} testID="add-skip-photo-btn" style={{ marginTop: 6 }}>
              <Text style={{ color: theme.textSubtle, textAlign: "center", fontWeight: "600" }}>
                Enter manually without photo
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]} testID="add-screen-details">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => setStep("capture")} testID="add-back-btn">
              <Ionicons name="chevron-back" size={26} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: theme.text, marginLeft: 6 }]}>Receipt details</Text>
          </View>

          {imageUri ? (
            <View style={styles.previewWrap}>
              <Image source={{ uri: imageUri }} style={styles.preview} />
              {scanning ? (
                <View style={styles.scanOverlay} testID="add-ocr-loading">
                  <ActivityIndicator color="#fff" />
                  <Text style={{ color: "#fff", marginTop: 8, fontWeight: "600" }}>Scanning receipt...</Text>
                </View>
              ) : null}
              <TouchableOpacity
                style={[styles.changePhoto, { backgroundColor: theme.surface, borderColor: theme.border }]}
                onPress={() => setStep("capture")}
                testID="add-change-photo-btn"
              >
                <Ionicons name="refresh" size={14} color={theme.text} />
                <Text style={{ color: theme.text, fontWeight: "600", fontSize: 12 }}>Change</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.addPhoto, { backgroundColor: theme.muted, borderColor: theme.border }]}
              onPress={() => setStep("capture")}
              testID="add-photo-cta"
            >
              <Ionicons name="image-outline" size={28} color={theme.primary} />
              <Text style={{ color: theme.text, fontWeight: "600", marginTop: 6 }}>Add a photo (optional)</Text>
            </TouchableOpacity>
          )}

          {/* Shop name */}
          <FieldLabel theme={theme}>Shop / vendor name</FieldLabel>
          <View style={[styles.inputBox, { backgroundColor: theme.input, borderColor: theme.border }]}>
            <Ionicons name="storefront-outline" size={18} color={theme.textSubtle} />
            <TextInput
              testID="add-shop-input"
              value={shopName}
              onChangeText={setShopName}
              placeholder="e.g. Starbucks"
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, { color: theme.text }]}
              autoCapitalize="words"
            />
          </View>

          {/* Date */}
          <FieldLabel theme={theme}>Receipt date</FieldLabel>
          <TouchableOpacity
            testID="add-date-trigger"
            style={[styles.inputBox, { backgroundColor: theme.input, borderColor: theme.border }]}
            onPress={() => {
              setShowDatePicker(true);
              setShowCatPicker(false);
              setShowPayPicker(false);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="calendar-outline" size={18} color={theme.textSubtle} />
            <Text style={[styles.input, { color: theme.text, paddingVertical: 14 }]} testID="add-date-display">
              {formatDateShort(receiptDate)}
            </Text>
            <Ionicons name="chevron-down" size={18} color={theme.textSubtle} />
          </TouchableOpacity>
          {showDatePicker ? (
            Platform.OS === "web" ? (
              <View style={[styles.pickerWrap, { backgroundColor: theme.surface, borderColor: theme.border, padding: 12 }]}>
                {React.createElement("input", {
                  type: "date",
                  value: receiptDate,
                  max: new Date().toISOString().slice(0, 10),
                  onChange: (e: any) => {
                    if (e.target.value) setReceiptDate(e.target.value);
                  },
                  style: {
                    fontSize: 16,
                    padding: 10,
                    borderRadius: 10,
                    border: `1px solid ${theme.border}`,
                    backgroundColor: theme.input,
                    color: theme.text,
                    width: "100%",
                    outline: "none",
                  },
                })}
                <TouchableOpacity
                  onPress={() => setShowDatePicker(false)}
                  style={{ alignSelf: "flex-end", marginTop: 10 }}
                  testID="add-date-done"
                >
                  <Text style={{ color: theme.primary, fontWeight: "700" }}>Done</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <DateTimePicker
                value={(() => {
                  const d = new Date(receiptDate);
                  return isNaN(d.getTime()) ? new Date() : d;
                })()}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                maximumDate={new Date()}
                onChange={(event: DateTimePickerEvent, selected?: Date) => {
                  if (Platform.OS !== "ios") setShowDatePicker(false);
                  if (event.type === "set" && selected) {
                    setReceiptDate(selected.toISOString().slice(0, 10));
                  }
                  if (event.type === "dismissed") setShowDatePicker(false);
                }}
              />
            )
          ) : null}

          {/* Amount */}
          <FieldLabel theme={theme}>Total amount</FieldLabel>
          <View style={[styles.inputBox, { backgroundColor: theme.input, borderColor: theme.border }]}>
            <Ionicons name="cash-outline" size={18} color={theme.textSubtle} />
            <TextInput
              testID="add-amount-input"
              value={amount}
              onChangeText={(t) => setAmount(t.replace(/[^0-9.,]/g, ""))}
              placeholder="0.00"
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, { color: theme.text }]}
              keyboardType="decimal-pad"
            />
          </View>

          {/* Category */}
          <FieldLabel theme={theme}>Category</FieldLabel>
          <TouchableOpacity
            testID="add-category-trigger"
            style={[styles.inputBox, { backgroundColor: theme.input, borderColor: theme.border }]}
            onPress={() => {
              setShowCatPicker((v) => !v);
              setShowPayPicker(false);
            }}
            activeOpacity={0.8}
          >
            <Ionicons
              name={(CATEGORY_ICONS[category] || "pricetag-outline") as any}
              size={18}
              color={CATEGORY_COLORS[category] || theme.primary}
            />
            <Text style={[styles.input, { color: theme.text }]}>{category}</Text>
            <Ionicons name={showCatPicker ? "chevron-up" : "chevron-down"} size={18} color={theme.textSubtle} />
          </TouchableOpacity>
          {showCatPicker ? (
            <View style={[styles.pickerWrap, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              {CATEGORIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.pickerItem, c === category && { backgroundColor: theme.muted }]}
                  onPress={() => {
                    setCategory(c);
                    setShowCatPicker(false);
                  }}
                  testID={`add-cat-opt-${c}`}
                >
                  <View style={[styles.pickerDot, { backgroundColor: CATEGORY_COLORS[c] }]} />
                  <Text style={{ color: theme.text, fontWeight: c === category ? "700" : "500" }}>{c}</Text>
                  {c === category ? <Ionicons name="checkmark" size={16} color={theme.primary} /> : null}
                </TouchableOpacity>
              ))}
            </View>
          ) : null}

          {/* Payment mode */}
          <FieldLabel theme={theme}>Payment mode</FieldLabel>
          <TouchableOpacity
            testID="add-payment-trigger"
            style={[styles.inputBox, { backgroundColor: theme.input, borderColor: theme.border }]}
            onPress={() => {
              setShowPayPicker((v) => !v);
              setShowCatPicker(false);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="card-outline" size={18} color={theme.textSubtle} />
            <Text style={[styles.input, { color: theme.text }]}>{paymentMode}</Text>
            <Ionicons name={showPayPicker ? "chevron-up" : "chevron-down"} size={18} color={theme.textSubtle} />
          </TouchableOpacity>
          {showPayPicker ? (
            <View style={[styles.pickerWrap, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              {PAYMENT_MODES.map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[styles.pickerItem, p === paymentMode && { backgroundColor: theme.muted }]}
                  onPress={() => {
                    setPaymentMode(p);
                    setShowPayPicker(false);
                  }}
                  testID={`add-pay-opt-${p}`}
                >
                  <Text style={{ color: theme.text, fontWeight: p === paymentMode ? "700" : "500" }}>{p}</Text>
                  {p === paymentMode ? <Ionicons name="checkmark" size={16} color={theme.primary} /> : null}
                </TouchableOpacity>
              ))}
            </View>
          ) : null}

          {/* Notes */}
          <FieldLabel theme={theme}>Notes (optional)</FieldLabel>
          <View style={[styles.inputBox, { backgroundColor: theme.input, borderColor: theme.border, alignItems: "flex-start", minHeight: 70, paddingVertical: 12 }]}>
            <Ionicons name="document-text-outline" size={18} color={theme.textSubtle} style={{ marginTop: 2 }} />
            <TextInput
              testID="add-notes-input"
              value={notes}
              onChangeText={setNotes}
              placeholder="Any comments?"
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, { color: theme.text, minHeight: 60 }]}
              multiline
            />
          </View>

          <TouchableOpacity
            testID="add-save-btn"
            style={[styles.saveBtn, { backgroundColor: theme.primary, opacity: saving ? 0.7 : 1 }]}
            onPress={save}
            disabled={saving}
            activeOpacity={0.9}
          >
            {saving ? (
              <ActivityIndicator color={theme.primaryForeground} />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color={theme.primaryForeground} />
                <Text style={[styles.bigBtnText, { color: theme.primaryForeground }]}>Save receipt</Text>
              </>
            )}
          </TouchableOpacity>
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function FieldLabel({ children, theme }: { children: React.ReactNode; theme: any }) {
  return <Text style={{ color: theme.text, fontWeight: "600", fontSize: 13, marginTop: 18, marginBottom: 8 }}>{children}</Text>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { fontSize: 13, marginTop: 6, marginBottom: 8 },
  scroll: { padding: 20, paddingBottom: 140 },
  headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  captureWrap: { flex: 1, justifyContent: "center", paddingHorizontal: 20, paddingBottom: 100 },
  captureCard: {
    padding: 28,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
  },
  captureIcon: { width: 92, height: 92, borderRadius: 46, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  captureTitle: { fontSize: 19, fontWeight: "700" },
  captureBody: { fontSize: 13, textAlign: "center", marginTop: 6, marginBottom: 22 },
  bigBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    width: "100%",
    gap: 8,
    marginBottom: 10,
  },
  bigBtnSecondary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    width: "100%",
    gap: 8,
    borderWidth: 1,
    marginBottom: 10,
  },
  bigBtnText: { fontSize: 15, fontWeight: "700" },
  previewWrap: { borderRadius: 18, overflow: "hidden", marginBottom: 4 },
  preview: { width: "100%", height: 200, resizeMode: "cover", borderRadius: 18 },
  scanOverlay: {
    position: "absolute",
    inset: 0,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
  },
  changePhoto: {
    position: "absolute",
    bottom: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  addPhoto: {
    height: 140,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderStyle: "dashed",
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 50,
    borderWidth: 1,
    gap: 10,
  },
  input: { flex: 1, fontSize: 15 },
  pickerWrap: {
    marginTop: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 4,
    overflow: "hidden",
  },
  pickerItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  pickerDot: { width: 10, height: 10, borderRadius: 5 },
  saveBtn: {
    marginTop: 26,
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
  },
});
