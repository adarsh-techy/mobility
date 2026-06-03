import { useState } from "react";
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, Image, Modal, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useAuth } from "../../context/AuthContext";
import client from "../../api/client";
import { API_BASE_URL } from "../../config";

const SHADOW = {
  shadowColor: "#000",
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 3,
};

const TIME_SLOTS = [
  "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
  "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM",
];

function imgUri(raw) {
  if (!raw) return null;
  if (raw.startsWith("http")) return raw;
  return API_BASE_URL + raw;
}
function fmt(n) {
  if (!n) return "Price on request";
  return "₹" + Number(n).toLocaleString("en-IN");
}

// ── Step indicator ──────────────────────────────────────────────────────────
function StepIndicator({ current }) {
  const steps = [
    { n: 1, label: "Schedule" },
    { n: 2, label: "Delivery" },
    { n: 3, label: "Contact" },
  ];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 24, paddingVertical: 18, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#f3f4f6" }}>
      {steps.map((s, i) => {
        const isDone   = s.n < current;
        const isActive = s.n === current;
        return (
          <View key={s.n} style={{ flexDirection: "row", alignItems: "center", flex: i < steps.length - 1 ? 1 : 0 }}>
            <View style={{ alignItems: "center" }}>
              <View style={{
                width: 32, height: 32, borderRadius: 16,
                alignItems: "center", justifyContent: "center",
                backgroundColor: isDone ? "#22c55e" : isActive ? "#1a3a6b" : "#f3f4f6",
                borderWidth: isActive ? 0 : 0,
              }}>
                {isDone ? (
                  <Ionicons name="checkmark" size={16} color="#fff" />
                ) : (
                  <Text style={{ fontSize: 13, fontWeight: "800", color: isActive ? "#fff" : "#9ca3af" }}>{s.n}</Text>
                )}
              </View>
              <Text style={{
                fontSize: 10, fontWeight: "700", marginTop: 5,
                color: isDone ? "#22c55e" : isActive ? "#1a3a6b" : "#9ca3af",
              }}>
                {s.label}
              </Text>
            </View>
            {i < steps.length - 1 && (
              <View style={{
                flex: 1, height: 2, marginHorizontal: 6, marginBottom: 16,
                backgroundColor: isDone ? "#22c55e" : "#e5e7eb",
                borderRadius: 1,
              }} />
            )}
          </View>
        );
      })}
    </View>
  );
}

// ── Section label ───────────────────────────────────────────────────────────
function SectionLabel({ text }) {
  return (
    <Text style={{ fontSize: 11, fontWeight: "800", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 10 }}>
      {text}
    </Text>
  );
}

// ── Field label ─────────────────────────────────────────────────────────────
function FieldLabel({ text }) {
  return (
    <Text style={{ fontSize: 11, fontWeight: "700", color: "#6b7280", textTransform: "uppercase", letterSpacing: 0.7, marginBottom: 7 }}>
      {text}
    </Text>
  );
}

export default function BookNowScreen({ route, navigation }) {
  const { vehicle, color = "", fuelType = "Petrol", transmission = "Manual", selectedImage } = route.params || {};
  const { user } = useAuth();

  const [step, setStep] = useState(1);

  // Step 1
  const [pickupDate, setPickupDate]         = useState("");
  const [dateObj, setDateObj]               = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickupTime, setPickupTime]         = useState("");

  // Step 2
  const [deliveryType, setDeliveryType] = useState("home");
  const [address, setAddress]           = useState("");
  const [city, setCity]                 = useState("");
  const [zipCode, setZipCode]           = useState("");

  // Step 3
  const [phone, setPhone]   = useState(user?.phone || "");
  const [loading, setLoading] = useState(false);

  function onDateChange(event, selected) {
    if (Platform.OS === "android") setShowDatePicker(false);
    if (selected) {
      setDateObj(selected);
      const dd   = String(selected.getDate()).padStart(2, "0");
      const mm   = String(selected.getMonth() + 1).padStart(2, "0");
      const yyyy = selected.getFullYear();
      setPickupDate(`${dd}-${mm}-${yyyy}`);
    }
  }

  function handleNext() {
    if (step === 2 && deliveryType === "home" && !address.trim()) {
      Alert.alert("Required", "Please enter your delivery address.");
      return;
    }
    setStep(s => s + 1);
  }

  async function handleContinue() {
    if (!phone.trim()) { Alert.alert("Required", "Please enter your phone number."); return; }
    if (deliveryType === "home" && !address.trim()) { Alert.alert("Required", "Please enter your delivery address."); return; }
    setLoading(true);
    try {
      const res = await client.post("/api/orders", {
        customer_name: user.name,
        vehicle_id:    vehicle.id,
        amount:        vehicle.price || 0,
        colour:        color,
        delivery_type: deliveryType,
        phone:         phone.trim(),
        address:       deliveryType === "home" ? address.trim() : null,
        city:          deliveryType === "home" ? city.trim()    : null,
        zip_code:      deliveryType === "home" ? zipCode.trim() : null,
        pickup_date:   pickupDate || null,
        pickup_time:   pickupTime || null,
      });
      navigation.navigate("DocumentUpload", { orderId: res.data.id, vehicle });
    } catch (err) {
      Alert.alert("Booking failed", err.response?.data?.error || "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!vehicle) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: "#6b7280" }}>No vehicle selected.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }}>

      {/* iOS date picker modal */}
      {Platform.OS === "ios" && (
        <Modal transparent animationType="slide" visible={showDatePicker}>
          <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.35)" }}>
            <View style={{ backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingBottom: 32, paddingTop: 16 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <TouchableOpacity activeOpacity={0.75} onPress={() => setShowDatePicker(false)}>
                  <Text style={{ fontSize: 15, color: "#6b7280", fontWeight: "600" }}>Cancel</Text>
                </TouchableOpacity>
                <Text style={{ fontSize: 16, fontWeight: "800", color: "#111827" }}>Select Date</Text>
                <TouchableOpacity activeOpacity={0.75} onPress={() => setShowDatePicker(false)}>
                  <Text style={{ fontSize: 15, color: "#1a3a6b", fontWeight: "800" }}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker value={dateObj} mode="date" display="spinner" minimumDate={new Date()} onChange={onDateChange} style={{ height: 200 }} />
            </View>
          </View>
        </Modal>
      )}

      {/* Android date picker */}
      {showDatePicker && Platform.OS === "android" && (
        <DateTimePicker value={dateObj} mode="date" display="default" minimumDate={new Date()} onChange={onDateChange} />
      )}

      {/* ── Header ── */}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14, backgroundColor: "#1a3a6b" }}>
        <TouchableOpacity activeOpacity={0.75} onPress={() => navigation.goBack()} style={{ marginRight: 14, padding: 4 }}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: "800", color: "#fff" }}>Book Now</Text>
          <Text style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", marginTop: 1 }}>{vehicle.model}</Text>
        </View>
      </View>

      {/* ── Step indicator ── */}
      <StepIndicator current={step} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>

        {/* ── Vehicle summary mini card (sticky below step indicator) ── */}
        <View style={{ backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: "#f3f4f6", overflow: "hidden", marginBottom: 24, flexDirection: "row", ...SHADOW }}>
          {imgUri(selectedImage || vehicle.image_url) ? (
            <Image source={{ uri: imgUri(selectedImage || vehicle.image_url) }} style={{ width: 100, height: 80 }} resizeMode="cover" />
          ) : (
            <View style={{ width: 100, height: 80, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="car-outline" size={32} color="#1a3a6b" />
            </View>
          )}
          <View style={{ flex: 1, padding: 12, justifyContent: "center" }}>
            <Text style={{ fontSize: 14, fontWeight: "800", color: "#111827" }} numberOfLines={1}>{vehicle.model}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 6 }}>
              {[fuelType, transmission, color].filter(Boolean).map(tag => (
                <View key={tag} style={{ backgroundColor: "#e6f0fa", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}>
                  <Text style={{ fontSize: 10, fontWeight: "700", color: "#1a3a6b" }}>{tag}</Text>
                </View>
              ))}
            </View>
            <Text style={{ fontSize: 14, fontWeight: "800", color: "#1a3a6b", marginTop: 6 }}>{fmt(vehicle.price)}</Text>
          </View>
        </View>

        {/* ════════ STEP 1: Schedule ════════ */}
        {step === 1 && (
          <View>
            <SectionLabel text="Schedule Your Booking" />
            <View style={{ backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: "#f3f4f6", padding: 18, marginBottom: 8, ...SHADOW }}>

              {/* Date picker row */}
              <FieldLabel text="Preferred Date" />
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setShowDatePicker(true)}
                style={{
                  flexDirection: "row", alignItems: "center",
                  backgroundColor: "#f9fafb", borderWidth: 1.5, borderColor: "#e5e7eb",
                  borderRadius: 12, paddingHorizontal: 16, height: 52,
                  marginBottom: 18,
                }}
              >
                <Ionicons name="calendar-outline" size={20} color="#1a3a6b" />
                <Text style={{ flex: 1, marginLeft: 12, fontSize: 14, fontWeight: "600", color: pickupDate ? "#111827" : "#9ca3af" }}>
                  {pickupDate || "Select a date"}
                </Text>
                <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
              </TouchableOpacity>

              {/* Time slots */}
              <FieldLabel text="Preferred Time" />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {TIME_SLOTS.map(t => (
                  <TouchableOpacity
                    key={t}
                    activeOpacity={0.75}
                    onPress={() => setPickupTime(t)}
                    style={{
                      paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10,
                      borderWidth: 1.5,
                      borderColor: pickupTime === t ? "#1a3a6b" : "#e5e7eb",
                      backgroundColor: pickupTime === t ? "#1a3a6b" : "#fff",
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "700", color: pickupTime === t ? "#fff" : "#6b7280" }}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* ════════ STEP 2: Delivery ════════ */}
        {step === 2 && (
          <View>
            <SectionLabel text="Delivery Preference" />
            <View style={{ backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: "#f3f4f6", padding: 18, marginBottom: 8, ...SHADOW }}>

              {/* Radio-style delivery type buttons */}
              <FieldLabel text="How would you like to receive your vehicle?" />
              <View style={{ gap: 10, marginBottom: 20 }}>
                {[
                  { key: "home",       label: "Home Delivery",    desc: "We'll deliver right to your doorstep",        icon: "home-outline" },
                  { key: "dealership", label: "Collect at Showroom", desc: "Pick up from our QNL Motors showroom",      icon: "business-outline" },
                ].map(opt => {
                  const isSelected = deliveryType === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      activeOpacity={0.75}
                      onPress={() => setDeliveryType(opt.key)}
                      style={{
                        flexDirection: "row", alignItems: "center",
                        padding: 16, borderRadius: 14, borderWidth: 2,
                        borderColor: isSelected ? "#1a3a6b" : "#e5e7eb",
                        backgroundColor: isSelected ? "#e6f0fa" : "#f9fafb",
                        gap: 14,
                      }}
                    >
                      <View style={{
                        width: 40, height: 40, borderRadius: 12,
                        alignItems: "center", justifyContent: "center",
                        backgroundColor: isSelected ? "#1a3a6b" : "#e5e7eb",
                      }}>
                        <Ionicons name={opt.icon} size={20} color={isSelected ? "#fff" : "#9ca3af"} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: "800", color: isSelected ? "#1a3a6b" : "#111827" }}>{opt.label}</Text>
                        <Text style={{ fontSize: 12, color: "#9ca3af", marginTop: 2 }}>{opt.desc}</Text>
                      </View>
                      <View style={{
                        width: 20, height: 20, borderRadius: 10,
                        borderWidth: 2, borderColor: isSelected ? "#1a3a6b" : "#d1d5db",
                        alignItems: "center", justifyContent: "center",
                        backgroundColor: isSelected ? "#1a3a6b" : "transparent",
                      }}>
                        {isSelected && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#fff" }} />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Address fields */}
              {deliveryType === "home" && (
                <View>
                  <FieldLabel text="Street Address" />
                  <View style={{
                    backgroundColor: "#f9fafb", borderWidth: 1.5, borderColor: "#e5e7eb",
                    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 12,
                  }}>
                    <TextInput
                      value={address}
                      onChangeText={setAddress}
                      placeholder="House / Flat no, Street, Area"
                      placeholderTextColor="#c9ccd1"
                      multiline
                      numberOfLines={2}
                      style={{ fontSize: 14, color: "#111827" }}
                    />
                  </View>
                  <View style={{ flexDirection: "row", gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <FieldLabel text="City" />
                      <View style={{ backgroundColor: "#f9fafb", borderWidth: 1.5, borderColor: "#e5e7eb", borderRadius: 12, paddingHorizontal: 14, height: 52, justifyContent: "center" }}>
                        <TextInput value={city} onChangeText={setCity} placeholder="Kochi" placeholderTextColor="#c9ccd1" style={{ fontSize: 14, color: "#111827" }} />
                      </View>
                    </View>
                    <View style={{ flex: 1 }}>
                      <FieldLabel text="ZIP Code" />
                      <View style={{ backgroundColor: "#f9fafb", borderWidth: 1.5, borderColor: "#e5e7eb", borderRadius: 12, paddingHorizontal: 14, height: 52, justifyContent: "center" }}>
                        <TextInput value={zipCode} onChangeText={setZipCode} placeholder="682001" placeholderTextColor="#c9ccd1" keyboardType="numeric" style={{ fontSize: 14, color: "#111827" }} />
                      </View>
                    </View>
                  </View>
                </View>
              )}

              {deliveryType === "dealership" && (
                <View style={{ flexDirection: "row", alignItems: "flex-start", backgroundColor: "#eff6ff", borderRadius: 12, padding: 14, gap: 10, borderWidth: 1, borderColor: "#dbeafe" }}>
                  <Ionicons name="location-outline" size={18} color="#1a3a6b" style={{ marginTop: 1 }} />
                  <Text style={{ flex: 1, fontSize: 13, color: "#1e40af", lineHeight: 20 }}>
                    QNL Motors, MG Road, Kochi{"\n"}Open Mon–Sat, 9 AM – 7 PM
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* ════════ STEP 3: Contact ════════ */}
        {step === 3 && (
          <View>
            <SectionLabel text="Contact Details" />
            <View style={{ backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: "#f3f4f6", padding: 18, marginBottom: 8, ...SHADOW }}>

              {/* Read-only info rows */}
              {[
                { label: "Full Name", value: user?.name || "—", icon: "person-outline" },
                { label: "Email",     value: user?.email || "—", icon: "mail-outline" },
              ].map(row => (
                <View key={row.label} style={{ marginBottom: 14 }}>
                  <FieldLabel text={row.label} />
                  <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#f3f4f6", borderRadius: 12, paddingHorizontal: 14, height: 52, gap: 10 }}>
                    <Ionicons name={row.icon} size={16} color="#9ca3af" />
                    <Text style={{ fontSize: 14, color: "#374151", flex: 1 }} numberOfLines={1}>{row.value}</Text>
                    <Ionicons name="lock-closed-outline" size={13} color="#d1d5db" />
                  </View>
                </View>
              ))}

              <FieldLabel text="Phone Number" />
              <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#f9fafb", borderWidth: 1.5, borderColor: "#e5e7eb", borderRadius: 12, paddingHorizontal: 14, height: 52, gap: 10 }}>
                <Ionicons name="call-outline" size={16} color="#1a3a6b" />
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="+91 98000 00000"
                  placeholderTextColor="#c9ccd1"
                  keyboardType="phone-pad"
                  style={{ flex: 1, fontSize: 14, color: "#111827" }}
                />
              </View>
            </View>
          </View>
        )}

      </ScrollView>

      {/* ── Sticky bottom area ── */}
      <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: "#f3f4f6", paddingHorizontal: 20, paddingVertical: 14 }}>
        {step > 1 && (
          <TouchableOpacity activeOpacity={0.75} onPress={() => setStep(s => s - 1)} style={{ alignItems: "center", marginBottom: 10 }}>
            <Text style={{ fontSize: 14, color: "#6b7280", fontWeight: "600" }}>← Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={step < 3 ? handleNext : handleContinue}
          disabled={loading}
          style={{ backgroundColor: "#1a3a6b", borderRadius: 16, paddingVertical: 16, alignItems: "center", opacity: loading ? 0.7 : 1 }}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={{ color: "#fff", fontSize: 16, fontWeight: "800" }}>
              {step < 3 ? `Continue  →` : "Confirm Booking"}
            </Text>
          )}
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}
