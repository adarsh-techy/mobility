import { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, ActivityIndicator, RefreshControl, SectionList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import client from "../../api/client";

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function getSectionKey(dateStr) {
  if (!dateStr) return "Older";
  const date = new Date(dateStr);
  const now   = new Date();
  const diffMs = now - date;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays <= 7)  return "This Week";

  const month = date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  return month;
}

function groupTasksBySections(tasks) {
  const order = ["Today", "This Week"];
  const map = {};

  tasks.forEach((t) => {
    const key = getSectionKey(t.completed_at);
    if (!map[key]) map[key] = [];
    map[key].push(t);
  });

  const sections = [];
  order.forEach((k) => {
    if (map[k]) {
      sections.push({ title: k, data: map[k] });
      delete map[k];
    }
  });

  // Remaining month keys, sorted newest first
  Object.keys(map)
    .sort((a, b) => {
      const da = new Date(map[b][0]?.completed_at || 0);
      const db = new Date(map[a][0]?.completed_at || 0);
      return da - db;
    })
    .forEach((k) => {
      sections.push({ title: k, data: map[k] });
    });

  return sections;
}

function HistoryCard({ item }) {
  return (
    <View style={{
      backgroundColor: "#fff",
      borderRadius: 16,
      marginBottom: 10,
      paddingHorizontal: 14,
      paddingVertical: 14,
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      shadowColor: "#000",
      shadowOpacity: 0.05,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
      borderWidth: 1,
      borderColor: "#f0fdf4",
    }}>
      {/* Left: green check circle */}
      <View style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "#ecfdf5",
        borderWidth: 1.5,
        borderColor: "#6ee7b7",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        marginTop: 2,
      }}>
        <Ionicons name="checkmark-circle" size={26} color="#10b981" />
      </View>

      {/* Content */}
      <View style={{ flex: 1, minWidth: 0 }}>
        {/* Task chip + date row */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
          <View style={{
            backgroundColor: "#f1f5f9",
            borderRadius: 6,
            paddingHorizontal: 8,
            paddingVertical: 3,
          }}>
            <Text style={{ fontSize: 10, fontWeight: "800", color: "#475569", fontFamily: "monospace", letterSpacing: 0.5 }}>
              #{String(item.id).padStart(4, "0")}
            </Text>
          </View>
          <Text style={{ fontSize: 11, color: "#94a3b8", fontWeight: "500" }}>
            {formatDate(item.completed_at)}
          </Text>
        </View>

        {/* Vehicle model */}
        <Text style={{ fontSize: 15, fontWeight: "800", color: "#111827", marginBottom: 3 }} numberOfLines={1}>
          {item.vehicle_model || "Vehicle"}
        </Text>

        {/* Registration chip */}
        {item.registration_number ? (
          <View style={{
            backgroundColor: "#f8fafc",
            borderRadius: 6,
            paddingHorizontal: 8,
            paddingVertical: 3,
            alignSelf: "flex-start",
            marginBottom: 8,
            borderWidth: 1,
            borderColor: "#e2e8f0",
          }}>
            <Text style={{ fontSize: 10, color: "#64748b", fontFamily: "monospace", fontWeight: "700" }}>
              {item.registration_number}
            </Text>
          </View>
        ) : (
          <View style={{ marginBottom: 8 }} />
        )}

        {/* Route section */}
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Ionicons name="business-outline" size={13} color="#64748b" />
            <Text style={{ fontSize: 12, color: "#475569", fontWeight: "600" }} numberOfLines={1}>
              {item.from_yard_name || "Yard"}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 5, gap: 2 }}>
            {[...Array(3)].map((_, i) => (
              <View key={i} style={{ width: 3, height: 3, borderRadius: 1.5, backgroundColor: "#cbd5e1" }} />
            ))}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Ionicons name="location-outline" size={13} color="#10b981" />
            <Text style={{ fontSize: 12, color: "#047857", fontWeight: "600" }} numberOfLines={1}>
              {item.to_showroom}
            </Text>
          </View>
        </View>
      </View>

      {/* Right: Delivered badge */}
      <View style={{ alignItems: "flex-end", flexShrink: 0, paddingTop: 2 }}>
        <View style={{
          backgroundColor: "#ecfdf5",
          borderRadius: 20,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderWidth: 1,
          borderColor: "#6ee7b7",
        }}>
          <Text style={{ fontSize: 9, fontWeight: "900", color: "#065f46", letterSpacing: 0.8, textTransform: "uppercase" }}>
            Delivered
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function DriverHistoryScreen() {
  const { user } = useAuth();
  const [tasks, setTasks]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await client.get("/api/driver/tasks");
      const completed = res.data.filter(
        (t) => t.status === "completed" && (t.driver_id === user?.id || t.driver_name === user?.name)
      );
      setTasks(completed);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, [user]);

  useEffect(() => { load(); }, []);

  const sections = groupTasksBySections(tasks);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }}>
      {/* Header */}
      <View style={{ backgroundColor: "#1a3a6b", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 }}>
        <Text style={{ color: "#93c5fd", fontSize: 11, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 4 }}>
          Driver
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ color: "#fff", fontSize: 24, fontWeight: "800" }}>
            Delivery History
          </Text>
          {tasks.length > 0 && (
            <View style={{
              backgroundColor: "#10b981",
              borderRadius: 20,
              paddingHorizontal: 12,
              paddingVertical: 5,
            }}>
              <Text style={{ color: "#fff", fontSize: 12, fontWeight: "800" }}>
                {tasks.length} completed
              </Text>
            </View>
          )}
        </View>
        {tasks.length > 0 && (
          <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 12, marginTop: 4 }}>
            Your full delivery record
          </Text>
        )}
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#1a3a6b" />
          <Text style={{ marginTop: 12, color: "#94a3b8", fontSize: 13, fontWeight: "600" }}>
            Loading history…
          </Text>
        </View>
      ) : tasks.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 }}>
          <View style={{
            width: 80, height: 80, borderRadius: 40,
            backgroundColor: "#f1f5f9",
            alignItems: "center", justifyContent: "center",
            marginBottom: 16,
          }}>
            <Ionicons name="checkmark-done-circle-outline" size={40} color="#cbd5e1" />
          </View>
          <Text style={{ fontSize: 16, fontWeight: "700", color: "#475569", textAlign: "center" }}>
            No deliveries yet
          </Text>
          <Text style={{ fontSize: 13, color: "#94a3b8", marginTop: 6, textAlign: "center", lineHeight: 20 }}>
            Completed delivery tasks will appear here, organised by date.
          </Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, paddingTop: 14 }}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#1a3a6b" />
          }
          renderSectionHeader={({ section: { title, data } }) => (
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8, marginTop: 4, gap: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: "800", color: "#475569", textTransform: "uppercase", letterSpacing: 0.8 }}>
                {title}
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: "#e2e8f0" }} />
              <Text style={{ fontSize: 11, color: "#94a3b8", fontWeight: "600" }}>
                {data.length} {data.length === 1 ? "trip" : "trips"}
              </Text>
            </View>
          )}
          renderItem={({ item }) => <HistoryCard item={item} />}
        />
      )}
    </SafeAreaView>
  );
}
