import { useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  Image, Alert, ActivityIndicator, Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import client from "../../api/client";

const DOCS = [
  { key: "aadhar",  label: "Aadhar Card",      icon: "card-outline" },
  { key: "license", label: "Driving License",   icon: "id-card-outline" },
  { key: "pan",     label: "Pan Card",          icon: "document-text-outline" },
];

export default function DocumentUploadScreen({ route, navigation }) {
  const { orderId, vehicle } = route.params || {};
  const [files, setFiles]         = useState({});
  const [uploading, setUploading] = useState({});
  const [uploaded, setUploaded]   = useState({});
  const [showSuccess, setShowSuccess] = useState(false);

  const uploadedCount = Object.keys(uploaded).filter(k => uploaded[k]).length;
  const allDone       = uploadedCount === DOCS.length;

  async function pick(docKey, fromCamera) {
    try {
      let result;
      if (fromCamera) {
        const { granted } = await ImagePicker.requestCameraPermissionsAsync();
        if (!granted) { Alert.alert("Permission needed", "Camera access is required."); return; }
        result = await ImagePicker.launchCameraAsync({ quality: 0.8, allowsEditing: true });
      } else {
        const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!granted) { Alert.alert("Permission needed", "Gallery access is required."); return; }
        result = await ImagePicker.launchImageLibraryAsync({ quality: 0.8, allowsEditing: true });
      }
      if (result.canceled) return;
      const asset = result.assets[0];
      const ext   = asset.uri.split(".").pop().split("?")[0].toLowerCase() || "jpg";
      const file  = { uri: asset.uri, name: `${docKey}.${ext}`, type: `image/${ext}` };
      setFiles(p => ({ ...p, [docKey]: file }));
      await upload(docKey, file);
    } catch {
      Alert.alert("Error", "Could not access media. Please try again.");
    }
  }

  async function upload(docKey, file) {
    setUploading(p => ({ ...p, [docKey]: true }));
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("type", docKey);
      if (orderId) form.append("order_id", String(orderId));
      await client.post("/api/documents", form, { headers: { "Content-Type": "multipart/form-data" } });
      setUploaded(p => ({ ...p, [docKey]: true }));
    } catch (err) {
      Alert.alert("Upload failed", err.response?.data?.error || "Please try again.");
      setFiles(p => { const n = { ...p }; delete n[docKey]; return n; });
    } finally {
      setUploading(p => ({ ...p, [docKey]: false }));
    }
  }

  function promptPicker(docKey) {
    Alert.alert("Upload Document", "Choose source", [
      { text: "Camera",        onPress: () => pick(docKey, true) },
      { text: "Photo Library", onPress: () => pick(docKey, false) },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  function handleFinish() {
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      navigation.getParent()?.navigate("Orders");
    }, 2000);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f9fafb" }}>
      {/* Header */}
      <View style={{
        flexDirection: "row", alignItems: "center",
        paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16,
        backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#f3f4f6",
      }}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginRight: 14 }}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: "800", color: "#111827" }}>Upload Documents</Text>
          <Text style={{ fontSize: 12, color: "#9ca3af", marginTop: 1 }}>
            {uploadedCount} of {DOCS.length} documents uploaded
          </Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>

        {/* Progress bar */}
        <View style={{ backgroundColor: "#e5e7eb", borderRadius: 6, height: 6, marginBottom: 28, overflow: "hidden" }}>
          <View style={{
            height: 6, borderRadius: 6, backgroundColor: "#1a3a6b",
            width: `${(uploadedCount / DOCS.length) * 100}%`,
          }} />
        </View>

        <Text style={{ fontSize: 13, color: "#6b7280", lineHeight: 20, marginBottom: 24 }}>
          Please upload clear photos of each document to complete your booking verification.
        </Text>

        {/* Document Cards */}
        {DOCS.map(doc => {
          const isUploaded = uploaded[doc.key];
          const isUploading = uploading[doc.key];
          const file = files[doc.key];

          return (
            <View
              key={doc.key}
              style={{
                backgroundColor: "#fff", borderRadius: 16, borderWidth: 1.5,
                borderColor: isUploaded ? "#22c55e" : "#e5e7eb",
                marginBottom: 16, overflow: "hidden",
              }}
            >
              {/* Card header */}
              <View style={{ flexDirection: "row", alignItems: "center", padding: 16, gap: 12 }}>
                <View style={{
                  width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center",
                  backgroundColor: isUploaded ? "#f0fdf4" : "#eff6ff",
                }}>
                  <Ionicons name={isUploaded ? "checkmark-circle" : doc.icon} size={22} color={isUploaded ? "#22c55e" : "#1a3a6b"} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: "800", color: "#111827" }}>{doc.label}</Text>
                  <Text style={{ fontSize: 12, color: isUploaded ? "#22c55e" : "#9ca3af", marginTop: 2 }}>
                    {isUploaded ? "Uploaded successfully" : isUploading ? "Uploading…" : "Not uploaded yet"}
                  </Text>
                </View>
                {isUploading && <ActivityIndicator color="#1a3a6b" size="small" />}
              </View>

              {/* Preview if file selected */}
              {file && !isUploading && (
                <Image
                  source={{ uri: file.uri }}
                  style={{ width: "100%", height: 140 }}
                  resizeMode="cover"
                />
              )}

              {/* Action buttons */}
              {!isUploaded && !isUploading && (
                <View style={{ flexDirection: "row", gap: 12, padding: 14, paddingTop: file ? 12 : 0 }}>
                  <TouchableOpacity
                    onPress={() => pick(doc.key, true)}
                    style={{
                      flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
                      paddingVertical: 12, borderRadius: 12, backgroundColor: "#1a3a6b",
                    }}
                  >
                    <Ionicons name="camera-outline" size={18} color="#fff" />
                    <Text style={{ fontSize: 13, fontWeight: "700", color: "#fff" }}>Camera</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => pick(doc.key, false)}
                    style={{
                      flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
                      paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, borderColor: "#1a3a6b",
                    }}
                  >
                    <Ionicons name="images-outline" size={18} color="#1a3a6b" />
                    <Text style={{ fontSize: 13, fontWeight: "700", color: "#1a3a6b" }}>Gallery</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Re-upload option when done */}
              {isUploaded && (
                <TouchableOpacity
                  onPress={() => { setUploaded(p => ({ ...p, [doc.key]: false })); setFiles(p => { const n = { ...p }; delete n[doc.key]; return n; }); }}
                  style={{ paddingHorizontal: 16, paddingBottom: 14, alignSelf: "flex-start" }}
                >
                  <Text style={{ fontSize: 12, color: "#6b7280", textDecorationLine: "underline" }}>Re-upload</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}

        {/* Info */}
        <View style={{ flexDirection: "row", alignItems: "flex-start", backgroundColor: "#fffbeb", borderRadius: 12, padding: 14, marginBottom: 28, gap: 10 }}>
          <Ionicons name="information-circle-outline" size={18} color="#d97706" style={{ marginTop: 1 }} />
          <Text style={{ flex: 1, fontSize: 12, color: "#92400e", lineHeight: 19 }}>
            Ensure photos are clear and all four corners of the document are visible. Documents are reviewed within 24 hours.
          </Text>
        </View>

        {/* Submit */}
        <TouchableOpacity
          onPress={handleFinish}
          disabled={!allDone}
          style={{
            backgroundColor: allDone ? "#1a3a6b" : "#d1d5db",
            borderRadius: 14, paddingVertical: 16, alignItems: "center",
          }}
        >
          <Text style={{ color: allDone ? "#fff" : "#9ca3af", fontSize: 16, fontWeight: "800" }}>
            {allDone ? "Complete Booking" : `Upload ${DOCS.length - uploadedCount} more document${DOCS.length - uploadedCount !== 1 ? "s" : ""}`}
          </Text>
        </TouchableOpacity>
      </ScrollView>
      {/* Success overlay */}
      <Modal transparent animationType="fade" visible={showSuccess}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" }}>
          <View style={{
            backgroundColor: "#fff", borderRadius: 24, padding: 36,
            alignItems: "center", marginHorizontal: 40,
            shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 20, elevation: 10,
          }}>
            <View style={{
              width: 80, height: 80, borderRadius: 40,
              backgroundColor: "#f0fdf4", alignItems: "center", justifyContent: "center", marginBottom: 20,
            }}>
              <Ionicons name="checkmark-circle" size={52} color="#22c55e" />
            </View>
            <Text style={{ fontSize: 20, fontWeight: "800", color: "#111827", marginBottom: 8 }}>Booking Complete!</Text>
            <Text style={{ fontSize: 13, color: "#6b7280", textAlign: "center", lineHeight: 20 }}>
              Your booking for {vehicle?.model || "the vehicle"} has been placed successfully.
            </Text>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}
