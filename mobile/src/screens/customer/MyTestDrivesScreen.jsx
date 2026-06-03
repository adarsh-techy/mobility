import { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, ActivityIndicator,
  RefreshControl, Image, TouchableOpacity,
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

const STATUS_STYLE = {
  scheduled: { bg: "#e0e7ff", text: "#3730a3", label: "Scheduled" },
  confirmed: { bg: "#dcfce7", text: "#14532d", label: "Confirmed" },
  pending:   { bg: "#fef9c3", text: "#854d0e", label: "Pending"   },
  completed: { bg: "#f0fdf4", text: "#166534", label: "Completed" },
  cancelled: { bg: "#fee2e2", text: "#7f1d1d", label: "Cancelled" },
};

const CARD_SHADOW = {
  shadowColor: "#000",
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 3,
};

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatTime(d) {
  if (!d) return "—";
  return new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
}

function DriveCard({ drive, onPress }) {
  const style = STATUS_STYLE[drive.status] || STATUS_STYLE.scheduled;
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
        <View style={{ backgroundColor: "#10b981", paddingHorizontal: 16, paddingVertical: 8, flexDirection: "row", alignItems: "center" }}>
          <Ionicons name="checkmark-circle" size={15} color="#fff" style={{ marginRight: 6 }} />
          <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>Test Drive Confirmed!</Text>
        </View>
      )}

      {/* Vehicle image or placeholder */}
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
        {/* Title + status row */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
          <View style={{ flex: 1, marginRight: 10 }}>
            {/* Monospace booking ref chip */}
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

        {/* Date + time 2-col grid */}
        <View style={{ flexDirection: "row", backgroundColor: "#f8fafc", borderRadius: 10, padding: 10, marginBottom: 10 }}>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 10, color: "#9ca3af", fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>Date</Text>
            <Text style={{ fontSize: 13, fontWeight: "700", color: "#374151", marginTop: 2 }}>{formatDate(drive.scheduled_at)}</Text>
          </View>
          <View style={{ width: 1, backgroundColor: "#e5e7eb" }} />
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 10, color: "#9ca3af", fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>Time</Text>
            <Text style={{ fontSize: 13, fontWeight: "700", color: "#1a3a6b", marginTop: 2 }}>{formatTime(drive.scheduled_at)}</Text>
          </View>
        </View>

        {/* Meta rows */}
        {drive.dealership ? (
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
            <Ionicons name="location-outline" size={13} color="#9ca3af" style={{ marginRight: 5 }} />
            <Text style={{ fontSize: 12, color: "#6b7280" }}>{drive.dealership}</Text>
          </View>
        ) : null}

        {drive.colour ? (
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
            <Ionicons name="color-palette-outline" size={13} color="#9ca3af" style={{ marginRight: 5 }} />
            <Text style={{ fontSize: 12, color: "#6b7280" }}>Colour: {drive.colour}</Text>
          </View>
        ) : null}

        {drive.assigned_executive ? (
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
            <Ionicons name="person-outline" size={13} color="#9ca3af" style={{ marginRight: 5 }} />
            <Text style={{ fontSize: 12, color: "#6b7280" }}>Executive: {drive.assigned_executive}</Text>
          </View>
        ) : null}

        {/* "View Details →" footer row */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", paddingTop: 10, borderTopWidth: 1, borderTopColor: "#f1f5f9", marginTop: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: "#1a3a6b", marginRight: 3 }}>View Details</Text>
          <Ionicons name="arrow-forward" size={13} color="#1a3a6b" />
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function MyTestDrivesScreen({ navigation }) {
  const [drives, setDrives]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await client.get("/api/test-drives");
      setDrives(res.data);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }}>
      {/* Primary header */}
      <View style={{ backgroundColor: "#1a3a6b", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20, flexDirection: "row", alignItems: "center" }}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.75} style={{ marginRight: 14, padding: 2 }}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View>
          <Text style={{ color: "#93c5fd", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>History</Text>
          <Text style={{ color: "#fff", fontSize: 20, fontWeight: "800" }}>My Test Drives</Text>
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#1a3a6b" />
        </View>
      ) : (
        <FlatList
          data={drives}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#1a3a6b" />
          }
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingTop: 80, paddingBottom: 40 }}>
              <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center", marginBottom: 18 }}>
                <Ionicons name="car-sport-outline" size={44} color="#1a3a6b" />
              </View>
              <Text style={{ fontSize: 18, fontWeight: "700", color: "#374151", marginBottom: 8 }}>
                No test drives booked yet
              </Text>
              <Text style={{ fontSize: 13, color: "#9ca3af", textAlign: "center", lineHeight: 20, paddingHorizontal: 32, marginBottom: 24 }}>
                Get behind the wheel before you decide. Book a test drive straight from the Showroom.
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate("Showroom")}
                activeOpacity={0.8}
                style={{ backgroundColor: "#1a3a6b", borderRadius: 16, paddingVertical: 13, paddingHorizontal: 28, flexDirection: "row", alignItems: "center" }}
              >
                <Ionicons name="car-outline" size={17} color="#fff" style={{ marginRight: 8 }} />
                <Text style={{ color: "#fff", fontSize: 14, fontWeight: "700" }}>Schedule Your First Drive</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <DriveCard
              drive={item}
              onPress={() => navigation.navigate("TestDriveDetail", { driveId: item.id })}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}
