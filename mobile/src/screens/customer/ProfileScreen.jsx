import { View, Text, TouchableOpacity, ScrollView, Alert, Image, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth();

  function handleLogout() {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: logout },
    ]);
  }

  const initials = (user?.name || "U")
    .split(" ")
    .map(w => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const INFO_ROWS = [
    { icon: "person-outline",   label: "Full Name", value: user?.name },
    { icon: "mail-outline",     label: "Email",     value: user?.email },
  ];

  const QUICK_LINKS = [
    {
      icon: "receipt-outline",
      label: "My Orders",
      sub: "View your booking history",
      color: "#1a3a6b",
      bg: "#e6f0fa",
      onPress: () => navigation.navigate("Orders"),
    },
    {
      icon: "car-sport-outline",
      label: "Test Drives",
      sub: "Schedule or view test drives",
      color: "#0891b2",
      bg: "#ecfeff",
      onPress: () => navigation.navigate("MyTestDrives"),
    },
    {
      icon: "help-circle-outline",
      label: "Help & Support",
      sub: "Contact us or get assistance",
      color: "#7c3aed",
      bg: "#f5f3ff",
      onPress: () =>
        Alert.alert(
          "Help & Support",
          "QNL Motors — Kochi\n\nCall: +91 98400 00000\nEmail: support@qnlmotors.in\n\nShowroom hours: 9 AM – 7 PM (Mon–Sat)",
          [
            { text: "Call Now", onPress: () => Linking.openURL("tel:+919840000000") },
            { text: "Close", style: "cancel" },
          ]
        ),
    },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }}>
      {/* ── Header ── */}
      <View style={{ backgroundColor: "#1a3a6b", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 }}>
        <Text style={{ color: "rgba(147,197,253,0.8)", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 4 }}>
          Account
        </Text>
        <Text style={{ color: "#fff", fontSize: 24, fontWeight: "800" }}>Profile</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Avatar card (overlapping header) ── */}
        <View style={{
          marginHorizontal: 20,
          marginTop: -24,
          backgroundColor: "#fff",
          borderRadius: 20,
          borderWidth: 1,
          borderColor: "#f1f5f9",
          padding: 24,
          alignItems: "center",
          marginBottom: 16,
          shadowColor: "#000",
          shadowOpacity: 0.06,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 3,
        }}>
          {/* Avatar with ring */}
          <View style={{
            width: 100, height: 100, borderRadius: 50,
            borderWidth: 2.5,
            borderColor: "#1a3a6b",
            padding: 2,
            marginBottom: 14,
          }}>
            {user?.avatar ? (
              <Image
                source={{ uri: user.avatar }}
                style={{ width: 91, height: 91, borderRadius: 46 }}
              />
            ) : (
              <View style={{
                width: 91, height: 91, borderRadius: 46,
                backgroundColor: "#1a3a6b",
                alignItems: "center", justifyContent: "center",
              }}>
                <Text style={{ color: "#fff", fontSize: 30, fontWeight: "800" }}>{initials}</Text>
              </View>
            )}
          </View>

          <Text style={{ fontSize: 20, fontWeight: "800", color: "#111827", letterSpacing: -0.3 }}>
            {user?.name}
          </Text>
          <Text style={{ fontSize: 13, color: "#6b7280", marginTop: 3 }}>
            {user?.email}
          </Text>
        </View>

        {/* ── Info section ── */}
        <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1, marginHorizontal: 20, marginBottom: 8 }}>
          Account Info
        </Text>
        <View style={{
          marginHorizontal: 20,
          backgroundColor: "#fff",
          borderRadius: 18,
          borderWidth: 1,
          borderColor: "#f1f5f9",
          overflow: "hidden",
          marginBottom: 20,
          shadowColor: "#000",
          shadowOpacity: 0.06,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 3,
        }}>
          {INFO_ROWS.map((item, i) => (
            <View
              key={item.label}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 16,
                paddingVertical: 14,
                borderBottomWidth: i < INFO_ROWS.length - 1 ? 1 : 0,
                borderBottomColor: "#f1f5f9",
              }}
            >
              <View style={{
                width: 38, height: 38, borderRadius: 12,
                backgroundColor: "#e6f0fa",
                alignItems: "center", justifyContent: "center",
                marginRight: 14,
              }}>
                <Ionicons name={item.icon} size={18} color="#1a3a6b" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11, color: "#9ca3af", fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 }}>
                  {item.label}
                </Text>
                <Text style={{ fontSize: 14, fontWeight: "600", color: "#111827", marginTop: 2 }}>
                  {item.value || "—"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
            </View>
          ))}
        </View>

        {/* ── Quick links ── */}
        <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1, marginHorizontal: 20, marginBottom: 8 }}>
          Quick Links
        </Text>
        <View style={{
          marginHorizontal: 20,
          backgroundColor: "#fff",
          borderRadius: 18,
          borderWidth: 1,
          borderColor: "#f1f5f9",
          overflow: "hidden",
          marginBottom: 20,
          shadowColor: "#000",
          shadowOpacity: 0.06,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 3,
        }}>
          {QUICK_LINKS.map((item, i) => (
            <TouchableOpacity
              key={item.label}
              onPress={item.onPress}
              activeOpacity={0.75}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 16,
                paddingVertical: 16,
                minHeight: 64,
                borderBottomWidth: i < QUICK_LINKS.length - 1 ? 1 : 0,
                borderBottomColor: "#f1f5f9",
              }}
            >
              <View style={{
                width: 42, height: 42, borderRadius: 13,
                backgroundColor: item.bg,
                alignItems: "center", justifyContent: "center",
                marginRight: 14,
              }}>
                <Ionicons name={item.icon} size={21} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: "#111827" }}>{item.label}</Text>
                <Text style={{ fontSize: 12, color: "#9ca3af", marginTop: 2 }}>{item.sub}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
            </TouchableOpacity>
          ))}
        </View>

        {/* ── About section ── */}
        <View style={{
          marginHorizontal: 20,
          backgroundColor: "#e6f0fa",
          borderRadius: 18,
          padding: 16,
          marginBottom: 20,
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
        }}>
          <View style={{
            width: 44, height: 44, borderRadius: 22,
            backgroundColor: "#1a3a6b",
            alignItems: "center", justifyContent: "center",
            flexShrink: 0,
          }}>
            <Ionicons name="car-sport-outline" size={22} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13, fontWeight: "800", color: "#1a3a6b" }}>QNL Mobility</Text>
            <Text style={{ fontSize: 12, color: "#374151", marginTop: 2 }}>
              Tata Motors Authorised Dealer · Kochi, Kerala
            </Text>
            <Text style={{ fontSize: 11, color: "#6b7280", marginTop: 3 }}>
              Powered by QNL Mobility Platform · v1.0
            </Text>
          </View>
        </View>

        {/* ── Logout button ── */}
        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.75}
          style={{
            marginHorizontal: 20,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            paddingVertical: 16,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: "#fecaca",
            backgroundColor: "#fff5f5",
          }}
        >
          <View style={{
            width: 32, height: 32, borderRadius: 16,
            backgroundColor: "#fee2e2",
            alignItems: "center", justifyContent: "center",
          }}>
            <Ionicons name="log-out-outline" size={17} color="#ef4444" />
          </View>
          <Text style={{ color: "#ef4444", fontWeight: "700", fontSize: 15 }}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
