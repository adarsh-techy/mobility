import { useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, Alert, Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../context/AuthContext";
import client from "../../api/client";
import { API_BASE_URL } from "../../config";

function avatarUri(raw) {
  if (!raw) return null;
  if (raw.startsWith("http")) return raw;
  return API_BASE_URL + raw;
}

const CARD_SHADOW = {
  shadowColor: "#000",
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 3,
};

export default function DriverProfileScreen() {
  const { user, logout, refreshUser } = useAuth();
  const [location, setLocation]     = useState(user?.location || "");
  const [savingLoc, setSavingLoc]   = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const initials = (user?.name || "D")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const locationChanged = location.trim() !== "" && location !== user?.location;

  async function pickAndUpload(fromCamera) {
    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Permission required", fromCamera
        ? "Camera access is needed to take a photo."
        : "Photo library access is needed to choose a photo.");
      return;
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.7,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.7,
        });

    if (result.canceled) return;

    const asset = result.assets[0];
    const ext   = asset.uri.split(".").pop() || "jpg";

    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("avatar", {
        uri:  asset.uri,
        type: `image/${ext === "jpg" ? "jpeg" : ext}`,
        name: `avatar.${ext}`,
      });
      await client.patch("/api/driver/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await refreshUser();
    } catch {
      Alert.alert("Upload failed", "Could not update profile picture. Try again.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  function promptAvatarPicker() {
    Alert.alert("Profile Picture", "Choose a source", [
      { text: "Camera",         onPress: () => pickAndUpload(true)  },
      { text: "Photo Library",  onPress: () => pickAndUpload(false) },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  async function saveLocation() {
    if (!location.trim()) return;
    setSavingLoc(true);
    try {
      await client.patch("/api/driver/location", { location });
      await refreshUser();
      Alert.alert("Updated", "Location saved successfully.");
    } catch {
      Alert.alert("Error", "Failed to update location.");
    } finally {
      setSavingLoc(false);
    }
  }

  function handleLogout() {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: logout },
    ]);
  }

  const infoRows = [
    { icon: "person",   iconBg: "#e6f0fa", iconColor: "#1a3a6b", label: "Full Name", value: user?.name },
    { icon: "mail",     iconBg: "#fdf4ff", iconColor: "#a855f7", label: "Email",     value: user?.email },
    { icon: "location", iconBg: "#f0fdf4", iconColor: "#10b981", label: "Location",  value: user?.location || "Not set" },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }}>
      {/* ── Primary header (pb-10 for overlap effect) ── */}
      <View style={{ backgroundColor: "#1a3a6b", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 48 }}>
        <Text style={{ color: "#93c5fd", fontSize: 11, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 4 }}>
          Driver
        </Text>
        <Text style={{ color: "#fff", fontSize: 24, fontWeight: "800" }}>Profile</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Avatar card — overlaps header ── */}
        <View style={{
          marginHorizontal: 16,
          marginTop: -36,
          backgroundColor: "#fff",
          borderRadius: 20,
          padding: 24,
          alignItems: "center",
          ...CARD_SHADOW,
          borderWidth: 1,
          borderColor: "#f1f5f9",
          marginBottom: 14,
        }}>
          {/* Avatar with ring border */}
          <TouchableOpacity
            onPress={promptAvatarPicker}
            disabled={uploadingAvatar}
            activeOpacity={0.8}
            style={{ position: "relative", marginBottom: 14 }}
          >
            {/* Ring */}
            <View style={{
              width: 108,
              height: 108,
              borderRadius: 54,
              borderWidth: 3,
              borderColor: "#1a3a6b",
              padding: 3,
              backgroundColor: "#e6f0fa",
            }}>
              {avatarUri(user?.avatar) ? (
                <Image
                  source={{ uri: avatarUri(user.avatar) }}
                  style={{ width: "100%", height: "100%", borderRadius: 48 }}
                />
              ) : (
                <View style={{
                  flex: 1,
                  borderRadius: 48,
                  backgroundColor: "#1a3a6b",
                  alignItems: "center",
                  justifyContent: "center",
                }}>
                  <Text style={{ color: "#fff", fontSize: 32, fontWeight: "800" }}>{initials}</Text>
                </View>
              )}
            </View>

            {/* Upload overlay */}
            {uploadingAvatar && (
              <View style={{
                position: "absolute",
                top: 3, left: 3, right: 3, bottom: 3,
                borderRadius: 48,
                backgroundColor: "rgba(0,0,0,0.5)",
                alignItems: "center",
                justifyContent: "center",
              }}>
                <ActivityIndicator color="#fff" />
              </View>
            )}

            {/* Camera badge */}
            <View style={{
              position: "absolute",
              bottom: 4,
              right: 4,
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: "#2a5298",
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 2.5,
              borderColor: "#fff",
              shadowColor: "#000",
              shadowOpacity: 0.2,
              shadowRadius: 4,
              elevation: 3,
            }}>
              <Ionicons name="camera" size={16} color="#fff" />
            </View>
          </TouchableOpacity>

          {/* Name */}
          <Text style={{ fontSize: 19, fontWeight: "800", color: "#111827", textAlign: "center" }}>
            {user?.name}
          </Text>

          {/* Email */}
          <Text style={{ fontSize: 13, color: "#9ca3af", marginTop: 3, textAlign: "center" }}>
            {user?.email}
          </Text>

          {/* DRIVER badge — amber/gold */}
          <View style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            backgroundColor: "#fffbeb",
            borderWidth: 1.5,
            borderColor: "#fcd34d",
            paddingHorizontal: 14,
            paddingVertical: 5,
            borderRadius: 20,
            marginTop: 10,
          }}>
            <Ionicons name="car-sport" size={13} color="#b45309" />
            <Text style={{ color: "#92400e", fontSize: 11, fontWeight: "900", letterSpacing: 1.2, textTransform: "uppercase" }}>
              Driver
            </Text>
          </View>

          <Text style={{ fontSize: 11, color: "#b0bec5", marginTop: 10 }}>
            Tap the photo to update your picture
          </Text>
        </View>

        {/* ── Location update card ── */}
        <View style={{
          marginHorizontal: 16,
          backgroundColor: "#fff",
          borderRadius: 20,
          padding: 18,
          ...CARD_SHADOW,
          borderWidth: 1,
          borderColor: "#f1f5f9",
          marginBottom: 14,
        }}>
          {/* Card header */}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <View style={{
              width: 36, height: 36, borderRadius: 18,
              backgroundColor: "#f0fdf4",
              alignItems: "center", justifyContent: "center",
            }}>
              <Ionicons name="navigate" size={18} color="#10b981" />
            </View>
            <View>
              <Text style={{ fontSize: 15, fontWeight: "800", color: "#111827" }}>Update Location</Text>
              <Text style={{ fontSize: 11, color: "#94a3b8", marginTop: 1 }}>
                {user?.location ? `Current: ${user.location}` : "No location set"}
              </Text>
            </View>
          </View>

          {/* Input */}
          <View style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#f8fafc",
            borderWidth: 1.5,
            borderColor: locationChanged ? "#10b981" : "#e2e8f0",
            borderRadius: 14,
            paddingHorizontal: 14,
            paddingVertical: 2,
            gap: 8,
            marginBottom: 12,
          }}>
            <Ionicons
              name="location"
              size={16}
              color={locationChanged ? "#10b981" : "#94a3b8"}
            />
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="e.g. Kaloor Junction, Kochi"
              placeholderTextColor="#b0bec5"
              style={{ flex: 1, fontSize: 14, color: "#1e293b", fontWeight: "500", paddingVertical: 12 }}
            />
            {locationChanged && (
              <Ionicons name="checkmark-circle" size={18} color="#10b981" />
            )}
          </View>

          {/* Save button */}
          <TouchableOpacity
            onPress={saveLocation}
            disabled={savingLoc || !location.trim() || location === user?.location}
            activeOpacity={0.8}
            style={{
              backgroundColor: "#1a3a6b",
              height: 50,
              borderRadius: 14,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 8,
              opacity: (savingLoc || !location.trim() || location === user?.location) ? 0.4 : 1,
            }}
          >
            {savingLoc ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="save-outline" size={17} color="#fff" />
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>
                  Save Location
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* ── Info rows card ── */}
        <View style={{
          marginHorizontal: 16,
          backgroundColor: "#fff",
          borderRadius: 20,
          overflow: "hidden",
          ...CARD_SHADOW,
          borderWidth: 1,
          borderColor: "#f1f5f9",
          marginBottom: 14,
        }}>
          {infoRows.map((item, i) => (
            <View key={item.label}>
              <View style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 16,
                paddingVertical: 14,
                gap: 12,
              }}>
                {/* Icon with colored bg */}
                <View style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: item.iconBg,
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Ionicons name={item.icon} size={18} color={item.iconColor} />
                </View>

                {/* Label + value */}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, color: "#94a3b8", fontWeight: "600", marginBottom: 2, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    {item.label}
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: "700", color: "#111827" }} numberOfLines={1}>
                    {item.value}
                  </Text>
                </View>
              </View>
              {i < infoRows.length - 1 && (
                <View style={{ height: 1, backgroundColor: "#f8fafc", marginLeft: 66 }} />
              )}
            </View>
          ))}
        </View>

        {/* ── Logout button ── */}
        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.75}
          style={{
            marginHorizontal: 16,
            height: 54,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            borderRadius: 16,
            borderWidth: 1.5,
            borderColor: "#fecaca",
            backgroundColor: "#fff5f5",
            ...CARD_SHADOW,
            shadowColor: "#ef4444",
            shadowOpacity: 0.05,
          }}
        >
          <Ionicons name="log-out-outline" size={20} color="#ef4444" />
          <Text style={{ color: "#ef4444", fontWeight: "800", fontSize: 14 }}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
