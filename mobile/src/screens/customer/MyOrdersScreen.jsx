import { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import client from "../../api/client";
import { API_BASE_URL } from "../../config";

function imgUri(raw) {
  if (!raw) return null;
  if (raw.startsWith("http")) return raw;
  return API_BASE_URL + raw;
}

const DEPT_STEPS = [
  "Verification", "PDI", "Insurance", "RTO", "Accessories", "Accounts", "Delivery",
];

const STATUS_STYLE = {
  pending:   { bg: "#fef9c3", text: "#854d0e", label: "Pending"   },
  active:    { bg: "#dbeafe", text: "#1e3a8a", label: "Active"    },
  delivered: { bg: "#dcfce7", text: "#14532d", label: "Delivered" },
  cancelled: { bg: "#fee2e2", text: "#7f1d1d", label: "Cancelled" },
  blocked:   { bg: "#fce7f3", text: "#831843", label: "On Hold"   },
};

const TD_STATUS_STYLE = {
  scheduled: { bg: "#e0e7ff", text: "#3730a3", label: "Scheduled" },
  confirmed: { bg: "#dcfce7", text: "#14532d", label: "Confirmed" },
  pending:   { bg: "#fef9c3", text: "#854d0e", label: "Pending"   },
  completed: { bg: "#f0fdf4", text: "#166534", label: "Completed" },
  cancelled: { bg: "#fee2e2", text: "#7f1d1d", label: "Cancelled" },
  blocked:   { bg: "#fce7f3", text: "#831843", label: "On Hold"   },
};

function fmt(n) {
  if (!n) return "—";
  return "₹" + Number(n).toLocaleString("en-IN");
}

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatTime(d) {
  if (!d) return "";
  return new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
}

const CARD_SHADOW = {
  shadowColor: "#000",
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 3,
};

function OrderCard({ order, onPress }) {
  const style = STATUS_STYLE[order.status] || STATUS_STYLE.active;
  const stepIdx = DEPT_STEPS.indexOf(order.current_department);
  const progress = stepIdx >= 0 ? ((stepIdx + 1) / DEPT_STEPS.length) * 100 : 0;
  const hasImage = !!imgUri(order.vehicle_image_url);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={[CARD_SHADOW, { marginBottom: 16, borderRadius: 16, overflow: "hidden", backgroundColor: "#fff" }]}
    >
      {/* Primary left-border accent strip */}
      <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, backgroundColor: "#1a3a6b", borderTopLeftRadius: 16, borderBottomLeftRadius: 16, zIndex: 1 }} />

      {/* Vehicle thumbnail */}
      {hasImage ? (
        <Image
          source={{ uri: imgUri(order.vehicle_image_url) }}
          style={{ width: "100%", height: 140 }}
          resizeMode="cover"
        />
      ) : (
        <View style={{ width: "100%", height: 100, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="car-outline" size={44} color="#1a3a6b" />
        </View>
      )}

      <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14, marginLeft: 4 }}>
        {/* Title row */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>
              Order #{String(order.id).padStart(4, "0")}
            </Text>
            <Text style={{ fontSize: 17, fontWeight: "800", color: "#0f172a" }} numberOfLines={1}>
              {order.vehicle_model || "Vehicle"}
            </Text>
          </View>
          <View style={{ backgroundColor: style.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 }}>
            <Text style={{ color: style.text, fontSize: 11, fontWeight: "800" }}>{style.label}</Text>
          </View>
        </View>

        {/* Amount + date + delivery grid */}
        <View style={{ flexDirection: "row", backgroundColor: "#f8fafc", borderRadius: 10, padding: 10, marginBottom: 10 }}>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 10, color: "#9ca3af", fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>Amount</Text>
            <Text style={{ fontSize: 15, fontWeight: "800", color: "#1a3a6b", marginTop: 2 }}>{fmt(order.amount)}</Text>
          </View>
          <View style={{ width: 1, backgroundColor: "#e5e7eb" }} />
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 10, color: "#9ca3af", fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>Booked</Text>
            <Text style={{ fontSize: 12, fontWeight: "700", color: "#374151", marginTop: 2 }}>{formatDate(order.created_at)}</Text>
          </View>
          <View style={{ width: 1, backgroundColor: "#e5e7eb" }} />
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 10, color: "#9ca3af", fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>Delivery</Text>
            <Text style={{ fontSize: 12, fontWeight: "700", color: "#374151", marginTop: 2, textTransform: "capitalize" }}>{order.delivery_type || "—"}</Text>
          </View>
        </View>

        {/* Progress bar */}
        {order.current_department && order.status === "active" && (
          <View style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <Text style={{ fontSize: 11, color: "#6b7280", fontWeight: "600" }}>
                Stage: <Text style={{ color: "#1a3a6b", fontWeight: "800" }}>{order.current_department}</Text>
              </Text>
              <Text style={{ fontSize: 11, color: "#1a3a6b", fontWeight: "800" }}>{Math.round(progress)}%</Text>
            </View>
            <View style={{ backgroundColor: "#e6f0fa", borderRadius: 99, height: 6 }}>
              <View style={{ backgroundColor: "#1a3a6b", borderRadius: 99, height: 6, width: `${progress}%` }} />
            </View>
          </View>
        )}

        {order.colour ? (
          <Text style={{ fontSize: 11, color: "#9ca3af", marginBottom: 8 }}>
            Colour: <Text style={{ color: "#374151", fontWeight: "600" }}>{order.colour}</Text>
          </Text>
        ) : null}

        {/* Footer */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", paddingTop: 2 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: "#1a3a6b", marginRight: 3 }}>View Details</Text>
          <Ionicons name="chevron-forward" size={14} color="#1a3a6b" />
        </View>
      </View>
    </TouchableOpacity>
  );
}

function TestDriveCard({ drive, onPress }) {
  const style = TD_STATUS_STYLE[drive.status] || TD_STATUS_STYLE.scheduled;
  const isConfirmed = drive.status === "confirmed";
  const hasImage = !!imgUri(drive.vehicle_image);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={[CARD_SHADOW, { marginBottom: 16, borderRadius: 16, overflow: "hidden", backgroundColor: "#fff" }]}
    >
      {/* Confirmed banner */}
      {isConfirmed && (
        <View style={{ backgroundColor: "#10b981", paddingHorizontal: 16, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Ionicons name="checkmark-circle" size={15} color="#fff" />
          <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>Test Drive Confirmed!</Text>
        </View>
      )}

      {/* Vehicle image / placeholder */}
      {hasImage ? (
        <Image
          source={{ uri: imgUri(drive.vehicle_image) }}
          style={{ width: "100%", height: 130 }}
          resizeMode="cover"
        />
      ) : (
        <View style={{ width: "100%", height: 90, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="car-sport-outline" size={40} color="#1a3a6b" />
        </View>
      )}

      <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14 }}>
        {/* Title row */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
          <View style={{ flex: 1, marginRight: 10 }}>
            {/* Booking ref chip */}
            <View style={{ backgroundColor: "#f1f5f9", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3, alignSelf: "flex-start", marginBottom: 5 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#475569", fontFamily: "monospace" }}>
                {drive.booking_ref || `#${drive.id}`}
              </Text>
            </View>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f172a" }} numberOfLines={1}>
              {drive.vehicle_model || "Test Drive"}
            </Text>
          </View>
          <View style={{ backgroundColor: style.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 }}>
            <Text style={{ color: style.text, fontSize: 11, fontWeight: "800" }}>{style.label}</Text>
          </View>
        </View>

        {/* Date + time mini grid */}
        <View style={{ flexDirection: "row", backgroundColor: "#f8fafc", borderRadius: 10, padding: 10, marginBottom: 10 }}>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 10, color: "#9ca3af", fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>Date</Text>
            <Text style={{ fontSize: 13, fontWeight: "700", color: "#374151", marginTop: 2 }}>{formatDate(drive.scheduled_at)}</Text>
          </View>
          <View style={{ width: 1, backgroundColor: "#e5e7eb" }} />
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 10, color: "#9ca3af", fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>Time</Text>
            <Text style={{ fontSize: 13, fontWeight: "700", color: "#1a3a6b", marginTop: 2 }}>{formatTime(drive.scheduled_at) || "—"}</Text>
          </View>
        </View>

        {/* Meta rows */}
        {drive.dealership ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 4 }}>
            <Ionicons name="location-outline" size={13} color="#9ca3af" />
            <Text style={{ fontSize: 12, color: "#6b7280" }}>{drive.dealership}</Text>
          </View>
        ) : null}

        {drive.assigned_executive ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 4 }}>
            <Ionicons name="person-outline" size={13} color="#9ca3af" />
            <Text style={{ fontSize: 12, color: "#6b7280" }}>Executive: {drive.assigned_executive}</Text>
          </View>
        ) : null}

        {/* Footer */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", paddingTop: 6, borderTopWidth: 1, borderTopColor: "#f1f5f9", marginTop: 4 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: "#1a3a6b", marginRight: 3 }}>View Details</Text>
          <Ionicons name="chevron-forward" size={14} color="#1a3a6b" />
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function MyOrdersScreen({ navigation }) {
  const [activeTab, setActiveTab]     = useState("orders");
  const [orders, setOrders]           = useState([]);
  const [testDrives, setTestDrives]   = useState([]);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const [ordRes, tdRes] = await Promise.all([
        client.get("/api/orders"),
        client.get("/api/test-drives"),
      ]);
      setOrders(ordRes.data);
      setTestDrives(tdRes.data);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, []);

  const confirmedCount = testDrives.filter(d => d.status === "confirmed").length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }}>
      {/* White sticky header with title + underline tabs */}
      <View style={{ backgroundColor: "#fff", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 0, borderBottomWidth: 1, borderBottomColor: "#f1f5f9", shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>
        <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 3 }}>Customer</Text>
        <Text style={{ fontSize: 24, fontWeight: "800", color: "#0f172a", marginBottom: 14 }}>My Activity</Text>

        {/* Underline tab bar */}
        <View style={{ flexDirection: "row" }}>
          <TouchableOpacity
            onPress={() => setActiveTab("orders")}
            activeOpacity={0.75}
            style={{ marginRight: 24, paddingBottom: 12, borderBottomWidth: 3, borderBottomColor: activeTab === "orders" ? "#1a3a6b" : "transparent" }}
          >
            <Text style={{ fontSize: 14, fontWeight: "700", color: activeTab === "orders" ? "#1a3a6b" : "#9ca3af" }}>
              Bookings ({orders.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab("testdrives")}
            activeOpacity={0.75}
            style={{ paddingBottom: 12, borderBottomWidth: 3, borderBottomColor: activeTab === "testdrives" ? "#1a3a6b" : "transparent", flexDirection: "row", alignItems: "center" }}
          >
            <Text style={{ fontSize: 14, fontWeight: "700", color: activeTab === "testdrives" ? "#1a3a6b" : "#9ca3af" }}>
              Test Drives ({testDrives.length})
            </Text>
            {confirmedCount > 0 && (
              <View style={{ backgroundColor: "#10b981", borderRadius: 99, width: 18, height: 18, alignItems: "center", justifyContent: "center", marginLeft: 6 }}>
                <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>{confirmedCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#1a3a6b" />
        </View>
      ) : activeTab === "orders" ? (
        <FlatList
          data={orders}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#1a3a6b" />
          }
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingTop: 80, paddingBottom: 40 }}>
              <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
                <Ionicons name="receipt-outline" size={40} color="#1a3a6b" />
              </View>
              <Text style={{ fontSize: 17, fontWeight: "700", color: "#374151", marginBottom: 6 }}>No bookings yet</Text>
              <Text style={{ fontSize: 13, color: "#9ca3af", textAlign: "center", lineHeight: 20, paddingHorizontal: 32 }}>
                Your vehicle bookings will appear here once you place an order from the Showroom tab.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <OrderCard
              order={item}
              onPress={() => navigation.navigate("OrderDetail", { orderId: item.id })}
            />
          )}
        />
      ) : (
        <FlatList
          data={testDrives}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#1a3a6b" />
          }
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingTop: 80, paddingBottom: 40 }}>
              <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
                <Ionicons name="car-sport-outline" size={40} color="#1a3a6b" />
              </View>
              <Text style={{ fontSize: 17, fontWeight: "700", color: "#374151", marginBottom: 6 }}>No test drives yet</Text>
              <Text style={{ fontSize: 13, color: "#9ca3af", textAlign: "center", lineHeight: 20, paddingHorizontal: 32 }}>
                Experience a vehicle before you buy — schedule a test drive from the Showroom tab.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TestDriveCard
              drive={item}
              onPress={() => navigation.navigate("TestDriveDetail", { driveId: item.id })}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}
