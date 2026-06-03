import { useEffect, useState } from "react";
import { View, Text, ScrollView, ActivityIndicator, Image, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import client from "../../api/client";
import { API_BASE_URL } from "../../config";

function imgUri(raw) {
  if (!raw) return null;
  if (raw.startsWith("http")) return raw;
  return API_BASE_URL + raw;
}

const WORKFLOW = [
  "Verification", "PDI", "Insurance", "RTO", "Accessories", "Accounts", "Delivery",
];

const STATUS_STYLE = {
  pending:   { bg: "#fef9c3", text: "#854d0e", icon: "time-outline",             label: "Pending"   },
  active:    { bg: "#dbeafe", text: "#1e3a8a", icon: "play-circle-outline",      label: "Active"    },
  delivered: { bg: "#dcfce7", text: "#14532d", icon: "checkmark-circle-outline", label: "Delivered" },
  cancelled: { bg: "#fee2e2", text: "#7f1d1d", icon: "close-circle-outline",     label: "Cancelled" },
};

const CARD_SHADOW = {
  shadowColor: "#000",
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 3,
};

function fmt(n) {
  if (!n) return "—";
  return "₹" + Number(n).toLocaleString("en-IN");
}

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function InfoRow({ icon, label, value }) {
  if (!value || value === "—") return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#f8fafc" }}>
      <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center", marginRight: 12 }}>
        <Ionicons name={icon} size={16} color="#1a3a6b" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 10, color: "#9ca3af", fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</Text>
        <Text style={{ fontSize: 14, fontWeight: "600", color: "#1e293b", marginTop: 1 }}>{value}</Text>
      </View>
    </View>
  );
}

export default function OrderDetailScreen({ route, navigation }) {
  const { orderId } = route.params;
  const [order, setOrder]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    client.get(`/api/orders/${orderId}`)
      .then((r) => setOrder(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color="#1a3a6b" />
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center" }}>
        <Ionicons name="receipt-outline" size={48} color="#d1d5db" />
        <Text style={{ color: "#6b7280", fontWeight: "600", marginTop: 12, fontSize: 16 }}>Order not found.</Text>
      </SafeAreaView>
    );
  }

  const style = STATUS_STYLE[order.status] || STATUS_STYLE.active;
  const currentIdx = WORKFLOW.indexOf(order.current_department);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }}>
      {/* Header — primary bg */}
      <View style={{ backgroundColor: "#1a3a6b", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 18, flexDirection: "row", alignItems: "center" }}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.75} style={{ marginRight: 12, padding: 2 }}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#93c5fd", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>
            Order #{String(order.id).padStart(4, "0")}
          </Text>
          <Text style={{ color: "#fff", fontSize: 18, fontWeight: "800" }} numberOfLines={1}>
            {order.vehicle_model || "Vehicle"}
          </Text>
        </View>
        <View style={{ backgroundColor: style.bg, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 }}>
          <Text style={{ color: style.text, fontSize: 11, fontWeight: "800" }}>{style.label}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        {/* Vehicle image — full width, rounded bottom */}
        {imgUri(order.vehicle_image_url) ? (
          <Image
            source={{ uri: imgUri(order.vehicle_image_url) }}
            style={{ width: "100%", height: 200, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }}
            resizeMode="cover"
          />
        ) : (
          <View style={{ width: "100%", height: 160, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center", borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }}>
            <Ionicons name="car-outline" size={60} color="#1a3a6b" />
          </View>
        )}

        <View style={{ padding: 16 }}>
          {/* Workflow vertical stepper */}
          {order.status === "active" && (
            <View style={[{ backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: "#f1f5f9" }, CARD_SHADOW]}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 14 }}>
                Delivery Progress
              </Text>
              {WORKFLOW.map((dept, i) => {
                const done    = i < currentIdx;
                const current = i === currentIdx;
                const isLast  = i === WORKFLOW.length - 1;
                return (
                  <View key={dept} style={{ flexDirection: "row", alignItems: "flex-start" }}>
                    {/* Circle + connector line */}
                    <View style={{ alignItems: "center", width: 32, marginRight: 14 }}>
                      <View style={{
                        width: 32, height: 32, borderRadius: 16,
                        backgroundColor: done ? "#10b981" : current ? "#1a3a6b" : "#f1f5f9",
                        alignItems: "center", justifyContent: "center",
                        borderWidth: current ? 0 : 0,
                      }}>
                        <Ionicons
                          name={done ? "checkmark" : current ? "ellipse" : "ellipse-outline"}
                          size={14}
                          color={done || current ? "#fff" : "#d1d5db"}
                        />
                      </View>
                      {!isLast && (
                        <View style={{ width: 2, flex: 1, minHeight: 18, backgroundColor: done ? "#10b981" : "#e5e7eb", marginVertical: 2 }} />
                      )}
                    </View>
                    {/* Label */}
                    <View style={{ flex: 1, paddingBottom: isLast ? 0 : 16, paddingTop: 4 }}>
                      <Text style={{ fontSize: 14, fontWeight: done ? "600" : current ? "800" : "500", color: done ? "#059669" : current ? "#1a3a6b" : "#9ca3af" }}>
                        {dept}
                      </Text>
                      {current && (
                        <Text style={{ fontSize: 11, color: "#2a5298", fontWeight: "600", marginTop: 2 }}>In Progress</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Booking Details */}
          <View style={[{ backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: "#f1f5f9" }, CARD_SHADOW]}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 8 }}>
              Booking Details
            </Text>

            {/* Amount + date side-by-side grid */}
            <View style={{ flexDirection: "row", backgroundColor: "#f8fafc", borderRadius: 10, padding: 12, marginBottom: 10 }}>
              <View style={{ flex: 1, alignItems: "center" }}>
                <Text style={{ fontSize: 10, color: "#9ca3af", fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>Amount</Text>
                <Text style={{ fontSize: 18, fontWeight: "800", color: "#1a3a6b", marginTop: 3 }}>{fmt(order.amount)}</Text>
              </View>
              <View style={{ width: 1, backgroundColor: "#e5e7eb" }} />
              <View style={{ flex: 1, alignItems: "center" }}>
                <Text style={{ fontSize: 10, color: "#9ca3af", fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>Booked On</Text>
                <Text style={{ fontSize: 13, fontWeight: "700", color: "#374151", marginTop: 3 }}>{formatDate(order.created_at)}</Text>
              </View>
            </View>

            <InfoRow icon="person-outline"       label="Customer"    value={order.customer_name} />
            <InfoRow icon="color-palette-outline" label="Colour"      value={order.colour} />
            <InfoRow icon="navigate-outline"      label="Delivery"    value={order.delivery_type === "home" ? "Home Delivery" : order.delivery_type === "showroom" ? "Showroom Pickup" : order.delivery_type} />
            <InfoRow icon="call-outline"          label="Phone"       value={order.phone} />
            {order.verified_at && (
              <InfoRow icon="shield-checkmark-outline" label="Verified On" value={formatDate(order.verified_at)} />
            )}
          </View>

          {/* Delivery address card */}
          {order.delivery_type === "home" && order.address && (
            <View style={[{ backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: "#f1f5f9" }, CARD_SHADOW]}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10 }}>
                Delivery Address
              </Text>
              <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
                <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                  <Ionicons name="location" size={17} color="#1a3a6b" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: "600", color: "#1e293b", lineHeight: 20 }}>{order.address}</Text>
                  {order.city ? (
                    <Text style={{ fontSize: 12, color: "#9ca3af", marginTop: 3 }}>{order.city}{order.zip_code ? ` — ${order.zip_code}` : ""}</Text>
                  ) : null}
                </View>
              </View>
            </View>
          )}

          {order.delivery_type === "showroom" && order.showroom && (
            <View style={[{ backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: "#f1f5f9" }, CARD_SHADOW]}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10 }}>
                Pickup Showroom
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                  <Ionicons name="business-outline" size={17} color="#1a3a6b" />
                </View>
                <Text style={{ fontSize: 14, fontWeight: "600", color: "#1e293b", flex: 1 }}>{order.showroom}</Text>
              </View>
            </View>
          )}

          {/* Delivery date banner */}
          {order.pickup_date && (
            <View style={{ backgroundColor: "#e6f0fa", borderWidth: 1, borderColor: "rgba(26,58,107,0.15)", borderRadius: 16, padding: 16, flexDirection: "row", alignItems: "center" }}>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "#1a3a6b", alignItems: "center", justifyContent: "center", marginRight: 14 }}>
                <Ionicons name="calendar" size={20} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: "#1a3a6b", textTransform: "uppercase", letterSpacing: 1, marginBottom: 3 }}>
                  Scheduled Delivery
                </Text>
                <Text style={{ fontSize: 16, fontWeight: "800", color: "#0f2243" }}>
                  {formatDate(order.pickup_date)}{order.pickup_time ? ` · ${order.pickup_time}` : ""}
                </Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
