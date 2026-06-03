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

function imgUri(raw) {
  if (!raw) return null;
  if (raw.startsWith("http")) return raw;
  return API_BASE_URL + raw;
}

const TIMES = ["9:00 AM","10:00 AM","11:00 AM","12:00 PM","1:00 PM","2:00 PM","3:00 PM","4:00 PM","5:00 PM"];

const LOCATIONS = [
  "QNL Motors — MG Road, Kochi",
  "QNL Motors — Kaloor, Kochi",
  "QNL Motors — Edappally, Kochi",
  "QNL Motors — Thrippunithura",
  "QNL Motors — Aluva",
  "Customer's Location (Home Visit)",
];

export default function ScheduleDriveScreen({ route, navigation }) {
  const { vehicle, color = "", isFleet = false } = route.params || {};
  const { user } = useAuth();

  const [date, setDate]           = useState("");
  const [dateObj, setDateObj]     = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [time, setTime]           = useState(TIMES[0]);
  const [phone, setPhone]     = useState(user?.phone || "");
  const [location, setLocation] = useState(LOCATIONS[0]);
  const [notes, setNotes]     = useState("");
  const [loading, setLoading] = useState(false);

  function onDateChange(event, selected) {
    if (Platform.OS === "android") setShowDatePicker(false);
    if (selected) {
      setDateObj(selected);
      const yyyy = selected.getFullYear();
      const mm   = String(selected.getMonth() + 1).padStart(2, "0");
      const dd   = String(selected.getDate()).padStart(2, "0");
      setDate(`${yyyy}-${mm}-${dd}`);
    }
  }

  async function handleSubmit() {
    if (!date.trim()) {
      Alert.alert("Required", "Please enter a preferred date.");
      return;
    }
    if (!phone.trim()) {
      Alert.alert("Required", "Please enter your phone number.");
      return;
    }
    // Build ISO scheduled_at from date + time
    const [h, minPart] = time.replace(" AM", "").replace(" PM", "").split(":");
    let hours = parseInt(h);
    if (time.includes("PM") && hours !== 12) hours += 12;
    if (time.includes("AM") && hours === 12) hours = 0;
    const scheduled_at = `${date.trim()}T${String(hours).padStart(2, "0")}:${minPart || "00"}:00`;

    setLoading(true);
    try {
      await client.post("/api/test-drives", {
        customer_name:     user.name,
        vehicle_id:        isFleet ? null : vehicle.id,
        fleet_vehicle_id:  isFleet ? vehicle.id : null,
        scheduled_at,
        phone:             phone.trim(),
        dealership:        location,
        colour:            color,
        location_type:     location.includes("Home") ? "Home" : "Showroom",
        notes:             notes.trim() || null,
      });
      Alert.alert(
        "Test Drive Scheduled!",
        `We'll confirm your test drive for ${vehicle.model} on ${date} at ${time}. Expect a call from our team.`,
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      Alert.alert("Failed", err.response?.data?.error || "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">

      {/* iOS date picker modal */}
      {Platform.OS === "ios" && (
        <Modal transparent animationType="slide" visible={showDatePicker}>
          <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.35)" }}>
            <View style={{ backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingBottom: 32, paddingTop: 16 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text style={{ fontSize: 15, color: "#6b7280", fontWeight: "600" }}>Cancel</Text>
                </TouchableOpacity>
                <Text style={{ fontSize: 16, fontWeight: "800", color: "#111827" }}>Select Date</Text>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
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

      <View className="flex-row items-center px-5 py-4 bg-primary">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-white font-extrabold text-base">Schedule Test Drive</Text>
          <Text className="text-blue-300 text-xs">{vehicle?.model}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Vehicle card */}
        <View className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-5">
          {imgUri(vehicle?.image_url) ? (
            <Image source={{ uri: imgUri(vehicle.image_url) }} className="w-full h-32" resizeMode="cover" />
          ) : (
            <View className="w-full h-32 bg-primary-bg items-center justify-center">
              <Ionicons name="car-outline" size={44} color="#1a3a6b" />
            </View>
          )}
          <View className="px-4 py-3 flex-row justify-between items-center">
            <Text className="font-extrabold text-gray-900">{vehicle?.model}</Text>
            <Text className="text-xs text-gray-400">{vehicle?.year} · {color || "—"}</Text>
          </View>
        </View>

        {/* Date */}
        <View className="mb-4">
          <Text className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Preferred Date</Text>
          <TouchableOpacity
            onPress={() => setShowDatePicker(true)}
            style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14 }}
          >
            <Ionicons name="calendar-outline" size={16} color="#9ca3af" />
            <Text style={{ flex: 1, marginLeft: 12, fontSize: 14, fontWeight: "600", color: date ? "#111827" : "#9ca3af" }}>
              {date || "Select a date"}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
          </TouchableOpacity>
        </View>

        {/* Time */}
        <View className="mb-4">
          <Text className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Preferred Time</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {TIMES.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setTime(t)}
                className={`px-4 py-2.5 rounded-xl border ${
                  time === t ? "bg-primary border-primary" : "bg-white border-gray-200"
                }`}
              >
                <Text className={`text-xs font-bold ${time === t ? "text-white" : "text-gray-600"}`}>{t}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Phone */}
        <View className="mb-4">
          <Text className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Phone Number</Text>
          <View className="flex-row items-center bg-white border border-gray-200 rounded-xl px-4 py-3.5">
            <Ionicons name="call-outline" size={16} color="#9ca3af" />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98000 00000"
              placeholderTextColor="#9ca3af"
              keyboardType="phone-pad"
              className="flex-1 ml-3 text-sm text-gray-800 font-medium"
            />
          </View>
        </View>

        {/* Location */}
        <View className="mb-4">
          <Text className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Test Drive Location</Text>
          {LOCATIONS.map((loc) => (
            <TouchableOpacity
              key={loc}
              onPress={() => setLocation(loc)}
              className={`flex-row items-center px-4 py-3 rounded-xl mb-2 border ${
                location === loc ? "bg-primary-bg border-primary" : "bg-white border-gray-200"
              }`}
            >
              <Ionicons
                name={location === loc ? "radio-button-on" : "radio-button-off"}
                size={18}
                color={location === loc ? "#1a3a6b" : "#9ca3af"}
              />
              <Text className={`ml-3 text-sm font-medium ${location === loc ? "text-primary font-bold" : "text-gray-700"}`}>
                {loc}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Notes */}
        <View className="mb-6">
          <Text className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Notes (Optional)</Text>
          <View className="bg-white border border-gray-200 rounded-xl px-4 py-3.5">
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Any special requests or questions…"
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              className="text-sm text-gray-800 font-medium"
            />
          </View>
        </View>

        <TouchableOpacity
          onPress={handleSubmit}
          disabled={loading}
          className="bg-primary rounded-2xl py-4 items-center shadow-sm"
          style={{ opacity: loading ? 0.7 : 1 }}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <View className="flex-row items-center gap-2">
              <Ionicons name="car-outline" size={20} color="#fff" />
              <Text className="text-white font-extrabold text-base">Confirm Test Drive</Text>
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
