import { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, SectionList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import client from "../../api/client";

const TYPE_ICONS = {
  new_booking:          { icon: "receipt-outline",          color: "#3b82f6" },
  booking_verified:     { icon: "checkmark-circle-outline", color: "#10b981" },
  accounts_cleared:     { icon: "card-outline",             color: "#8b5cf6" },
  delivery_scheduled:   { icon: "calendar-outline",         color: "#f59e0b" },
  escalation:           { icon: "warning-outline",          color: "#ef4444" },
  driver_pickup:        { icon: "car-outline",              color: "#f97316" },
  driver_delivered:     { icon: "home-outline",             color: "#10b981" },
  test_drive_requested: { icon: "car-sport-outline",        color: "#1a3a6b" },
  test_drive_confirmed: { icon: "checkmark-circle-outline", color: "#10b981" },
};

function getIcon(type) {
  return TYPE_ICONS[type] || { icon: "notifications-outline", color: "#6b7280" };
}

function timeAgo(d) {
  const diff = Date.now() - new Date(d).getTime();
  const min  = Math.floor(diff / 60000);
  if (min < 1)  return "Just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24)  return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

function isToday(d) {
  const date = new Date(d);
  const now  = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth()    === now.getMonth() &&
    date.getDate()     === now.getDate()
  );
}

function groupByDate(items) {
  const today   = items.filter(n => isToday(n.created_at));
  const earlier = items.filter(n => !isToday(n.created_at));
  const sections = [];
  if (today.length)   sections.push({ title: "Today",   data: today });
  if (earlier.length) sections.push({ title: "Earlier", data: earlier });
  return sections;
}

export default function NotificationsScreen() {
  const [items, setItems]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await client.get("/api/notifications");
      setItems(res.data);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, []);

  async function markRead(id) {
    try {
      await client.patch(`/api/notifications/${id}/read`);
      setItems(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch {}
  }

  async function markAllRead() {
    try {
      await client.patch("/api/notifications/read-all");
      setItems(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch {}
  }

  const unreadCount = items.filter(n => !n.is_read).length;
  const sections    = groupByDate(items);

  function renderItem({ item }) {
    const { icon, color } = getIcon(item.type);
    // Split message: bold the first sentence or up to 40 chars
    const msg       = item.message || "";
    const splitIdx  = msg.indexOf(". ") > 0 && msg.indexOf(". ") < 60 ? msg.indexOf(". ") + 1 : Math.min(msg.length, 45);
    const msgBold   = msg.slice(0, splitIdx).trim();
    const msgRest   = msg.slice(splitIdx).trim();

    return (
      <TouchableOpacity
        onPress={() => !item.is_read && markRead(item.id)}
        activeOpacity={0.75}
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          backgroundColor: "#fff",
          borderRadius: 16,
          marginBottom: 10,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: item.is_read ? "#f1f5f9" : "#dbeafe",
          shadowColor: "#000",
          shadowOpacity: 0.04,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 1 },
          elevation: 2,
        }}
      >
        {/* Unread left accent bar */}
        {!item.is_read && (
          <View style={{
            width: 4,
            position: "absolute",
            left: 0, top: 0, bottom: 0,
            backgroundColor: "#3b82f6",
          }} />
        )}

        <View style={{ flex: 1, flexDirection: "row", alignItems: "flex-start", padding: 14, paddingLeft: item.is_read ? 14 : 18 }}>
          {/* Icon circle */}
          <View style={{
            width: 44, height: 44, borderRadius: 22,
            backgroundColor: color + "18",
            alignItems: "center", justifyContent: "center",
            marginRight: 12,
            flexShrink: 0,
          }}>
            <Ionicons name={icon} size={22} color={color} />
          </View>

          {/* Text */}
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: item.is_read ? "#374151" : "#111827", lineHeight: 19 }}>
              {msgBold}
            </Text>
            {msgRest ? (
              <Text style={{ fontSize: 13, color: "#6b7280", lineHeight: 19, marginTop: 1 }}>
                {msgRest}
              </Text>
            ) : null}
            <Text style={{ fontSize: 11, color: "#9ca3af", marginTop: 5, fontWeight: "500" }}>
              {timeAgo(item.created_at)}
            </Text>
          </View>

          {/* Unread dot */}
          {!item.is_read && (
            <View style={{
              width: 8, height: 8, borderRadius: 4,
              backgroundColor: "#3b82f6",
              marginTop: 4, marginLeft: 6, flexShrink: 0,
            }} />
          )}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }}>
      {/* ── Header ── */}
      <View style={{ backgroundColor: "#1a3a6b", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View>
            <Text style={{ color: "rgba(147,197,253,0.8)", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 4 }}>
              Alerts
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Text style={{ color: "#fff", fontSize: 24, fontWeight: "800" }}>Notifications</Text>
              {unreadCount > 0 && (
                <View style={{
                  backgroundColor: "#ef4444",
                  borderRadius: 20,
                  paddingHorizontal: 8, paddingVertical: 3,
                  minWidth: 24, alignItems: "center",
                }}>
                  <Text style={{ color: "#fff", fontSize: 11, fontWeight: "800" }}>{unreadCount}</Text>
                </View>
              )}
            </View>
          </View>
          {unreadCount > 0 && (
            <TouchableOpacity
              onPress={markAllRead}
              activeOpacity={0.75}
              style={{
                backgroundColor: "rgba(255,255,255,0.12)",
                borderWidth: 1, borderColor: "rgba(255,255,255,0.2)",
                paddingHorizontal: 12, paddingVertical: 8,
                borderRadius: 12,
                marginTop: 4,
              }}
            >
              <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>Mark all read</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#1a3a6b" />
        </View>
      ) : items.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 }}>
          <Ionicons name="notifications-off-outline" size={60} color="#d1d5db" />
          <Text style={{ color: "#6b7280", fontWeight: "700", fontSize: 16, marginTop: 16 }}>No notifications yet</Text>
          <Text style={{ color: "#9ca3af", fontSize: 13, marginTop: 6, textAlign: "center" }}>
            You're all caught up! Swipe down to refresh.
          </Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor="#1a3a6b"
            />
          }
          renderSectionHeader={({ section }) => (
            <Text style={{
              fontSize: 11,
              fontWeight: "700",
              color: "#9ca3af",
              textTransform: "uppercase",
              letterSpacing: 1,
              marginBottom: 10,
              marginTop: section.title === "Earlier" ? 8 : 0,
            }}>
              {section.title}
            </Text>
          )}
          renderItem={renderItem}
        />
      )}
    </SafeAreaView>
  );
}
