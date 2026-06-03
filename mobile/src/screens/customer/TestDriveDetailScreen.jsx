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

const STATUS_STYLE = {
  pending:   { bg: "#fef9c3", text: "#854d0e", label: "Pending"   },
  scheduled: { bg: "#e0e7ff", text: "#3730a3", label: "Scheduled" },
  confirmed: { bg: "#dcfce7", text: "#14532d", label: "Confirmed" },
  completed: { bg: "#f0fdf4", text: "#166534", label: "Completed" },
  cancelled: { bg: "#fee2e2", text: "#7f1d1d", label: "Cancelled" },
};

const STEPS = [
  { key: "pending",   icon: "time-outline",             label: "Requested"  },
  { key: "scheduled", icon: "calendar-outline",          label: "Scheduled"  },
  { key: "confirmed", icon: "checkmark-circle-outline",  label: "Confirmed"  },
  { key: "completed", icon: "flag-outline",              label: "Completed"  },
];

const STEP_ORDER = ["pending", "scheduled", "confirmed", "completed"];

const CARD_SHADOW = {
  shadowColor: "#000",
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 3,
};

function InfoRow({ icon, label, value }) {
  if (!value) return null;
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

function formatDate(d) {
  if (!d) return null;
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatTime(d) {
  if (!d) return null;
  return new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
}

export default function TestDriveDetailScreen({ route, navigation }) {
  const { driveId } = route.params ?? {};
  const [drive, setDrive]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    if (!driveId) { setLoading(false); setErrorMsg("Invalid test drive."); return; }
    client.get(`/api/test-drives/${driveId}`)
      .then((r) => setDrive(r.data))
      .catch((err) => setErrorMsg(err.response?.data?.error || "Could not load test drive details."))
      .finally(() => setLoading(false));
  }, [driveId]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color="#1a3a6b" />
      </SafeAreaView>
    );
  }

  if (errorMsg || !drive) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center", paddingHorizontal: 32 }}>
        <Ionicons name="car-sport-outline" size={48} color="#d1d5db" />
        <Text style={{ color: "#374151", fontWeight: "700", marginTop: 12, fontSize: 16, textAlign: "center" }}>
          {errorMsg || "Test drive not found."}
        </Text>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{ marginTop: 20, backgroundColor: "#1a3a6b", borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 }}
        >
          <Text style={{ color: "#fff", fontWeight: "700" }}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const style       = STATUS_STYLE[drive.status] || STATUS_STYLE.scheduled;
  const currentIdx  = STEP_ORDER.indexOf(drive.status);
  const isCancelled = drive.status === "cancelled";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }}>
      {/* Primary header */}
      <View style={{ backgroundColor: "#1a3a6b", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 18, flexDirection: "row", alignItems: "center" }}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.75} style={{ marginRight: 12, padding: 2 }}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#93c5fd", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>
            {drive.booking_ref || `#${drive.id}`}
          </Text>
          <Text style={{ color: "#fff", fontSize: 18, fontWeight: "800" }} numberOfLines={1}>
            {drive.vehicle_model || "Test Drive"}
          </Text>
        </View>
        <View style={{ backgroundColor: style.bg, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 }}>
          <Text style={{ color: style.text, fontSize: 11, fontWeight: "800" }}>{style.label}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        {/* Vehicle image — full width 220px, rounded bottom, booking ref chip overlay */}
        <View style={{ position: "relative" }}>
          {imgUri(drive.vehicle_image) ? (
            <Image
              source={{ uri: imgUri(drive.vehicle_image) }}
              style={{ width: "100%", height: 220, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }}
              resizeMode="cover"
            />
          ) : (
            <View style={{ width: "100%", height: 180, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center", borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }}>
              <Ionicons name="car-sport-outline" size={64} color="#1a3a6b" />
            </View>
          )}
          {/* Booking ref chip — absolute bottom-left */}
          <View style={{ position: "absolute", bottom: 14, left: 14 }}>
            <View style={{ backgroundColor: "rgba(15,34,67,0.82)", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}>
              <Text style={{ color: "#e0e7ff", fontSize: 12, fontWeight: "700", fontFamily: "monospace" }}>
                {drive.booking_ref || `#${drive.id}`}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ padding: 16 }}>
          {/* Cancelled state */}
          {isCancelled && (
            <View style={[{ backgroundColor: "#fff5f5", borderWidth: 1, borderColor: "#fecaca", borderRadius: 16, padding: 20, marginBottom: 14, alignItems: "center" }, CARD_SHADOW]}>
              <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: "#fee2e2", alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
                <Ionicons name="close-circle" size={34} color="#ef4444" />
              </View>
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#b91c1c", marginBottom: 6 }}>Test Drive Cancelled</Text>
              <Text style={{ fontSize: 13, color: "#ef4444", textAlign: "center", lineHeight: 19 }}>
                This test drive has been cancelled. Please contact your dealership or book a new slot.
              </Text>
            </View>
          )}

          {/* Status timeline (horizontal stepper) */}
          {!isCancelled && (
            <View style={[{ backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: "#f1f5f9" }, CARD_SHADOW]}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 16 }}>
                Status
              </Text>
              {/* Horizontal stepper row */}
              <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
                {STEPS.map((step, i) => {
                  const done    = i < currentIdx;
                  const current = i === currentIdx;
                  const isLast  = i === STEPS.length - 1;
                  return (
                    <View key={step.key} style={{ flex: 1, alignItems: "center" }}>
                      {/* Circle + connector line wrapper */}
                      <View style={{ flexDirection: "row", alignItems: "center", width: "100%" }}>
                        {/* Left connector */}
                        <View style={{ flex: 1, height: 2, backgroundColor: i === 0 ? "transparent" : done || (i <= currentIdx) ? "#10b981" : "#e5e7eb" }} />
                        {/* Circle */}
                        <View style={{
                          width: 32, height: 32, borderRadius: 16,
                          backgroundColor: done ? "#10b981" : current ? "#1a3a6b" : "#f1f5f9",
                          alignItems: "center", justifyContent: "center",
                        }}>
                          <Ionicons
                            name={done ? "checkmark" : step.icon}
                            size={14}
                            color={done || current ? "#fff" : "#d1d5db"}
                          />
                        </View>
                        {/* Right connector */}
                        <View style={{ flex: 1, height: 2, backgroundColor: isLast ? "transparent" : done ? "#10b981" : "#e5e7eb" }} />
                      </View>
                      {/* Label below */}
                      <Text style={{
                        fontSize: 10, fontWeight: current ? "800" : done ? "600" : "500",
                        color: done ? "#059669" : current ? "#1a3a6b" : "#9ca3af",
                        marginTop: 6, textAlign: "center",
                      }}>
                        {step.label}
                      </Text>
                      {current && (
                        <Text style={{ fontSize: 9, color: "#2a5298", fontWeight: "700", marginTop: 1, textAlign: "center" }}>
                          In Progress
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Schedule card */}
          <View style={[{ backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: "#f1f5f9" }, CARD_SHADOW]}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10 }}>
              Schedule
            </Text>
            {/* Date + time side-by-side grid */}
            {(formatDate(drive.scheduled_at) || formatTime(drive.scheduled_at)) && (
              <View style={{ flexDirection: "row", backgroundColor: "#f8fafc", borderRadius: 10, padding: 12, marginBottom: 10 }}>
                <View style={{ flex: 1, alignItems: "center" }}>
                  <Text style={{ fontSize: 10, color: "#9ca3af", fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>Date</Text>
                  <Text style={{ fontSize: 15, fontWeight: "800", color: "#1a3a6b", marginTop: 3 }}>{formatDate(drive.scheduled_at) || "—"}</Text>
                </View>
                <View style={{ width: 1, backgroundColor: "#e5e7eb" }} />
                <View style={{ flex: 1, alignItems: "center" }}>
                  <Text style={{ fontSize: 10, color: "#9ca3af", fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }}>Time</Text>
                  <Text style={{ fontSize: 15, fontWeight: "800", color: "#1a3a6b", marginTop: 3 }}>{formatTime(drive.scheduled_at) || "—"}</Text>
                </View>
              </View>
            )}
            <InfoRow icon="location-outline" label="Dealership"    value={drive.dealership} />
            <InfoRow icon="home-outline"     label="Location Type" value={drive.location_type} />
          </View>

          {/* Booking details card */}
          <View style={[{ backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: "#f1f5f9" }, CARD_SHADOW]}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10 }}>
              Booking Details
            </Text>
            <InfoRow icon="car-outline"             label="Vehicle"         value={drive.vehicle_model} />
            <InfoRow icon="color-palette-outline"   label="Colour"          value={drive.colour} />
            <InfoRow icon="call-outline"            label="Phone"           value={drive.phone} />
            <InfoRow icon="person-outline"          label="Sales Executive" value={drive.assigned_executive} />
            <InfoRow icon="document-text-outline"   label="Notes"           value={drive.notes} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
