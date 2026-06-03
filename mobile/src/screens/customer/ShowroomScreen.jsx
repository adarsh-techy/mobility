import { useEffect, useState, useCallback, useRef } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  Image, ActivityIndicator, Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import client from "../../api/client";
import { API_BASE_URL } from "../../config";

const { width } = Dimensions.get("window");
const CARD_W = width * 0.46;

function imgUri(raw) {
  if (!raw) return null;
  if (raw.startsWith("http")) return raw;
  return API_BASE_URL + raw;
}

function fmt(n) {
  if (!n) return "Price on request";
  return "₹" + Number(n).toLocaleString("en-IN");
}

function getGreeting(firstName) {
  const hour = new Date().getHours();
  if (hour < 12) return { text: `Good morning, ${firstName}`, icon: "sunny-outline", iconColor: "#f59e0b" };
  if (hour < 18) return { text: `Good afternoon, ${firstName}`, icon: "partly-sunny-outline", iconColor: "#f97316" };
  return { text: `Good evening, ${firstName}`, icon: "moon-outline", iconColor: "#818cf8" };
}

export default function ShowroomScreen({ navigation }) {
  const { user } = useAuth();
  const [inventory, setInventory] = useState([]);
  const [fleet, setFleet]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState("");
  const scrollRef  = useRef(null);
  const testDriveY = useRef(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, fleetRes] = await Promise.all([
        client.get("/api/vehicles?status=available"),
        client.get("/api/test-drives/fleet"),
      ]);
      setInventory(invRes.data);
      setFleet(fleetRes.data.filter(v => v.status === "available"));
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, []);

  const filteredInventory = search
    ? inventory.filter(v => v.model?.toLowerCase().includes(search.toLowerCase()))
    : inventory;

  const firstName = user?.name?.split(" ")[0] || "Customer";
  const initials  = (user?.name || "U").split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
  const greeting  = getGreeting(firstName);

  function scrollToTestDrive() {
    scrollRef.current?.scrollTo({ y: testDriveY.current, animated: true });
  }

  const QUICK_ACTIONS = [
    { icon: "calendar-outline",  label: "Schedule",   color: "#1a3a6b", bg: "#e6f0fa",  onPress: scrollToTestDrive },
    { icon: "receipt-outline",   label: "My Orders",  color: "#0891b2", bg: "#ecfeff",  onPress: () => navigation.getParent()?.navigate("Orders") },
    { icon: "car-sport-outline", label: "Test Drive", color: "#7c3aed", bg: "#f5f3ff",  onPress: scrollToTestDrive },
    { icon: "map-outline",       label: "Track",      color: "#059669", bg: "#ecfdf5",  onPress: () => navigation.getParent()?.navigate("Orders") },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 36 }}
      >

        {/* ── Header ── */}
        <View style={{
          backgroundColor: "#fff",
          borderBottomWidth: 1,
          borderBottomColor: "#f1f5f9",
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 16,
          flexDirection: "row",
          alignItems: "center",
        }}>
          {/* Avatar */}
          <View style={{
            width: 46, height: 46, borderRadius: 23,
            backgroundColor: "#1a3a6b",
            alignItems: "center", justifyContent: "center",
            marginRight: 12,
            overflow: "hidden",
          }}>
            {imgUri(user?.avatar) ? (
              <Image source={{ uri: imgUri(user.avatar) }} style={{ width: 46, height: 46, borderRadius: 23 }} />
            ) : (
              <Text style={{ color: "#fff", fontSize: 15, fontWeight: "800" }}>{initials}</Text>
            )}
          </View>

          {/* Greeting */}
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 1 }}>
              <Ionicons name={greeting.icon} size={14} color={greeting.iconColor} />
              <Text style={{ fontSize: 12, color: "#9ca3af", fontWeight: "500" }}>
                {greeting.text}
              </Text>
            </View>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#111827" }}>
              Welcome to QNL Mobility
            </Text>
          </View>

          {/* Notification bell */}
          <TouchableOpacity
            onPress={() => navigation.getParent()?.navigate("Notifications")}
            activeOpacity={0.75}
            style={{
              width: 40, height: 40, borderRadius: 20,
              backgroundColor: "#f1f5f9",
              alignItems: "center", justifyContent: "center",
            }}
          >
            <Ionicons name="notifications-outline" size={20} color="#374151" />
          </TouchableOpacity>
        </View>

        {/* ── Search ── */}
        <View style={{
          flexDirection: "row", alignItems: "center",
          marginHorizontal: 20, marginTop: 16, marginBottom: 18,
          backgroundColor: "#fff",
          borderWidth: 1, borderColor: "#e5e7eb",
          borderRadius: 14,
          paddingHorizontal: 14,
          height: 52,
          shadowColor: "#000",
          shadowOpacity: 0.04,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
          elevation: 2,
        }}>
          <Ionicons name="search-outline" size={18} color="#9ca3af" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search Tata models…"
            placeholderTextColor="#9ca3af"
            style={{ flex: 1, marginLeft: 10, fontSize: 14, color: "#111827" }}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch("")} activeOpacity={0.75}>
              <Ionicons name="close-circle" size={18} color="#9ca3af" />
            </TouchableOpacity>
          ) : (
            <Ionicons name="mic-outline" size={18} color="#9ca3af" />
          )}
        </View>

        {/* ── Hero Banner ── */}
        <View style={{
          marginHorizontal: 20,
          borderRadius: 22,
          backgroundColor: "#1a3a6b",
          paddingHorizontal: 24,
          paddingTop: 30,
          paddingBottom: 28,
          marginBottom: 28,
          overflow: "hidden",
          minHeight: 110,
        }}>
          {/* Diagonal overlay for texture */}
          <View style={{
            position: "absolute", right: -20, top: -20,
            width: 160, height: 160, borderRadius: 80,
            backgroundColor: "rgba(255,255,255,0.05)",
          }} />
          <View style={{
            position: "absolute", right: 30, bottom: -30,
            width: 110, height: 110, borderRadius: 55,
            backgroundColor: "rgba(255,255,255,0.04)",
          }} />

          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: "rgba(147,197,253,0.9)", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 6 }}>
                Kochi's #1 Tata Dealer
              </Text>
              <Text style={{ color: "#fff", fontSize: 20, fontWeight: "800", lineHeight: 27, marginBottom: 18 }}>
                From Booking to{"\n"}Delivery Simplified
              </Text>
              <TouchableOpacity
                onPress={() => navigation.getParent()?.navigate("Orders")}
                activeOpacity={0.8}
                style={{
                  backgroundColor: "#fff",
                  paddingHorizontal: 20, paddingVertical: 10,
                  borderRadius: 22, alignSelf: "flex-start",
                  flexDirection: "row", alignItems: "center", gap: 4,
                }}
              >
                <Text style={{ color: "#1a3a6b", fontWeight: "800", fontSize: 13 }}>Explore Cars</Text>
                <Ionicons name="arrow-forward" size={13} color="#1a3a6b" />
              </TouchableOpacity>
            </View>
            <Ionicons name="car-outline" size={90} color="rgba(255,255,255,0.12)" />
          </View>
        </View>

        {loading ? (
          <View style={{ alignItems: "center", paddingVertical: 48 }}>
            <ActivityIndicator size="large" color="#1a3a6b" />
            <Text style={{ color: "#9ca3af", fontSize: 13, marginTop: 12 }}>Loading vehicles…</Text>
          </View>
        ) : (
          <>
            {/* ── Available Cars ── */}
            {filteredInventory.length > 0 ? (
              <View style={{ marginBottom: 24 }}>
                {/* Section header */}
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 14 }}>
                  <Text style={{ fontSize: 17, fontWeight: "800", color: "#111827" }}>
                    Available Cars
                  </Text>
                  <TouchableOpacity
                    onPress={() => navigation.navigate("AllVehicles")}
                    activeOpacity={0.75}
                    style={{ flexDirection: "row", alignItems: "center", gap: 2 }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: "700", color: "#1a3a6b" }}>
                      See all
                    </Text>
                    <Ionicons name="chevron-forward" size={13} color="#1a3a6b" />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
                >
                  {filteredInventory.slice(0, 6).map(v => (
                    <TouchableOpacity
                      key={v.id}
                      onPress={() => navigation.navigate("VehicleDetail", { vehicle: v })}
                      activeOpacity={0.75}
                      style={{
                        width: CARD_W,
                        backgroundColor: "#fff",
                        borderRadius: 18,
                        overflow: "hidden",
                        borderWidth: 1,
                        borderColor: "#f1f5f9",
                        shadowColor: "#000",
                        shadowOpacity: 0.06,
                        shadowRadius: 8,
                        shadowOffset: { width: 0, height: 2 },
                        elevation: 3,
                      }}
                    >
                      {/* Vehicle image */}
                      {imgUri(v.image_url) ? (
                        <Image
                          source={{ uri: imgUri(v.image_url) }}
                          style={{ width: CARD_W, height: 140 }}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={{ width: CARD_W, height: 140, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center" }}>
                          <Ionicons name="car-outline" size={48} color="#2a5298" />
                        </View>
                      )}

                      {/* Card content */}
                      <View style={{ paddingTop: 12, paddingHorizontal: 12, paddingBottom: 0 }}>
                        <Text style={{ fontSize: 14, fontWeight: "800", color: "#111827" }} numberOfLines={1}>
                          {v.model}
                        </Text>
                        <Text style={{ fontSize: 13, fontWeight: "700", color: "#1a3a6b", marginTop: 3 }}>
                          {fmt(v.price)}
                        </Text>
                      </View>

                      {/* VIEW strip */}
                      <View style={{
                        marginTop: 10,
                        backgroundColor: "#1a3a6b",
                        paddingVertical: 9,
                        alignItems: "center",
                        flexDirection: "row",
                        justifyContent: "center",
                        gap: 4,
                      }}>
                        <Text style={{ fontSize: 11, fontWeight: "800", color: "#fff", letterSpacing: 1 }}>VIEW</Text>
                        <Ionicons name="arrow-forward" size={11} color="#93c5fd" />
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : (
              <View style={{
                marginHorizontal: 20,
                backgroundColor: "#fff",
                borderRadius: 18,
                padding: 28,
                alignItems: "center",
                marginBottom: 24,
                borderWidth: 1,
                borderColor: "#f1f5f9",
                shadowColor: "#000",
                shadowOpacity: 0.06,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 },
                elevation: 3,
              }}>
                <Ionicons name="car-outline" size={60} color="#d1d5db" />
                <Text style={{ color: "#6b7280", fontWeight: "700", fontSize: 15, marginTop: 12 }}>No vehicles available</Text>
                <Text style={{ color: "#9ca3af", fontSize: 13, marginTop: 4 }}>Check back soon for new inventory.</Text>
              </View>
            )}

            {/* ── Explore All Button ── */}
            <TouchableOpacity
              style={{
                marginHorizontal: 20,
                backgroundColor: "#fff",
                borderWidth: 1, borderColor: "#e5e7eb",
                borderRadius: 16,
                paddingVertical: 16,
                alignItems: "center",
                marginBottom: 28,
                flexDirection: "row",
                justifyContent: "center",
                gap: 6,
              }}
              activeOpacity={0.75}
              onPress={() => navigation.navigate("AllVehicles")}
            >
              <Text style={{ fontSize: 14, fontWeight: "700", color: "#374151" }}>Explore All TATA Cars</Text>
              <Ionicons name="chevron-forward" size={15} color="#9ca3af" />
            </TouchableOpacity>

            {/* ── Test Drive Fleet ── */}
            {fleet.length > 0 && (
              <View
                style={{ marginBottom: 28 }}
                onLayout={e => { testDriveY.current = e.nativeEvent.layout.y; }}
              >
                {/* Section header */}
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 14 }}>
                  <Text style={{ fontSize: 17, fontWeight: "800", color: "#111827" }}>
                    Test Drive Fleet
                  </Text>
                  <View style={{
                    backgroundColor: "#e6f0fa",
                    paddingHorizontal: 10, paddingVertical: 3,
                    borderRadius: 20,
                  }}>
                    <Text style={{ fontSize: 11, fontWeight: "700", color: "#1a3a6b" }}>{fleet.length} available</Text>
                  </View>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
                >
                  {fleet.map(v => (
                    <TouchableOpacity
                      key={v.id}
                      activeOpacity={0.75}
                      style={{
                        width: CARD_W,
                        backgroundColor: "#fff",
                        borderRadius: 18,
                        overflow: "hidden",
                        borderWidth: 1,
                        borderColor: "#e6f0fa",
                        shadowColor: "#000",
                        shadowOpacity: 0.06,
                        shadowRadius: 8,
                        shadowOffset: { width: 0, height: 2 },
                        elevation: 3,
                      }}
                    >
                      {/* Left accent line */}
                      <View style={{
                        position: "absolute",
                        left: 0, top: 0, bottom: 0,
                        width: 4,
                        backgroundColor: "#1a3a6b",
                        zIndex: 1,
                      }} />

                      {imgUri(v.image_url) ? (
                        <Image
                          source={{ uri: imgUri(v.image_url) }}
                          style={{ width: CARD_W, height: 140 }}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={{ width: CARD_W, height: 140, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center" }}>
                          <Ionicons name="car-sport-outline" size={48} color="#1a3a6b" />
                        </View>
                      )}

                      <View style={{ padding: 12, paddingLeft: 14 }}>
                        {/* TEST DRIVE badge */}
                        <View style={{
                          flexDirection: "row", marginBottom: 6, alignSelf: "flex-start",
                          backgroundColor: "#1a3a6b",
                          paddingHorizontal: 8, paddingVertical: 3,
                          borderRadius: 6,
                        }}>
                          <Text style={{ fontSize: 9, fontWeight: "800", color: "#fff", letterSpacing: 0.8 }}>TEST DRIVE</Text>
                        </View>
                        <Text style={{ fontSize: 14, fontWeight: "800", color: "#111827" }} numberOfLines={1}>{v.model}</Text>
                        <Text style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}>{v.fuel_type} · {v.transmission}</Text>
                        <TouchableOpacity
                          onPress={() => navigation.navigate("ScheduleDrive", {
                            vehicle: { id: v.id, model: v.model, image_url: v.image_url, year: v.year, type: v.type },
                            color: "",
                            isFleet: true,
                          })}
                          activeOpacity={0.8}
                          style={{
                            marginTop: 10,
                            backgroundColor: "#1a3a6b",
                            borderRadius: 10,
                            paddingVertical: 9,
                            alignItems: "center",
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: "700", color: "#fff" }}>Schedule Drive</Text>
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* ── Quick Actions (2×2 grid) ── */}
            <View style={{ paddingHorizontal: 20 }}>
              <Text style={{ fontSize: 17, fontWeight: "800", color: "#111827", marginBottom: 16 }}>Quick Actions</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
                {QUICK_ACTIONS.map(action => (
                  <TouchableOpacity
                    key={action.label}
                    onPress={action.onPress}
                    activeOpacity={0.75}
                    style={{
                      width: (width - 52) / 2,
                      backgroundColor: "#fff",
                      borderRadius: 18,
                      paddingVertical: 20,
                      paddingHorizontal: 16,
                      alignItems: "center",
                      borderWidth: 1,
                      borderColor: "#f1f5f9",
                      shadowColor: "#000",
                      shadowOpacity: 0.06,
                      shadowRadius: 8,
                      shadowOffset: { width: 0, height: 2 },
                      elevation: 3,
                    }}
                  >
                    <View style={{
                      width: 52, height: 52, borderRadius: 26,
                      backgroundColor: action.bg,
                      alignItems: "center", justifyContent: "center",
                      marginBottom: 10,
                    }}>
                      <Ionicons name={action.icon} size={24} color={action.color} />
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: "700", color: "#111827", textAlign: "center" }}>
                      {action.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
