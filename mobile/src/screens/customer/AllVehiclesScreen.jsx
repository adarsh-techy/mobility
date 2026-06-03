import { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  Image, ActivityIndicator, ScrollView, RefreshControl,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import client from "../../api/client";
import { API_BASE_URL } from "../../config";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = (SCREEN_WIDTH - 48) / 2;

const SHADOW = {
  shadowColor: "#000",
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 3,
};

function imgUri(raw) {
  if (!raw) return null;
  if (raw.startsWith("http")) return raw;
  return API_BASE_URL + raw;
}

function fmt(n) {
  if (!n) return "Price on request";
  return "₹" + Number(n).toLocaleString("en-IN");
}

function getColors(v) {
  try { return Array.isArray(v.colors) ? v.colors : JSON.parse(v.colors || "[]"); }
  catch { return []; }
}

const COLOR_MAP = {
  white: "#f5f5f5", black: "#1a1a1a", silver: "#c0c0c0", red: "#c0392b",
  blue: "#1a3a6b", grey: "#95a5a6", green: "#27ae60", orange: "#e67e22",
  navy: "#001f5b", teal: "#16a085", pearl: "#f0f0f0", midnight: "#0d0d0d",
};
function colorHex(name = "") {
  const l = name.toLowerCase();
  for (const [k, v] of Object.entries(COLOR_MAP)) if (l.includes(k)) return v;
  return "#d1d5db";
}

function VehicleCard({ v, navigation }) {
  const colors = getColors(v);
  const uri = imgUri(v.image_url);

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() => navigation.navigate("VehicleDetail", { vehicle: v })}
      style={{
        width: CARD_WIDTH,
        backgroundColor: "#fff",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#f3f4f6",
        overflow: "hidden",
        marginBottom: 16,
        ...SHADOW,
      }}
    >
      {/* Image */}
      {uri ? (
        <Image source={{ uri }} style={{ width: CARD_WIDTH, height: 150 }} resizeMode="cover" />
      ) : (
        <View style={{ width: CARD_WIDTH, height: 150, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="car-outline" size={44} color="#1a3a6b" />
        </View>
      )}

      {/* Body */}
      <View style={{ padding: 12 }}>
        {/* Type chip */}
        {v.type ? (
          <View style={{ alignSelf: "flex-start", backgroundColor: "#e6f0fa", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 6 }}>
            <Text style={{ fontSize: 9, fontWeight: "800", color: "#1a3a6b", textTransform: "uppercase", letterSpacing: 0.5 }}>{v.type}</Text>
          </View>
        ) : null}

        <Text style={{ fontSize: 14, fontWeight: "800", color: "#111827", marginBottom: 2 }} numberOfLines={1}>{v.model}</Text>
        <Text style={{ fontSize: 13, fontWeight: "800", color: "#1a3a6b", marginBottom: 8 }}>{fmt(v.price)}</Text>

        {/* Fuel + Transmission chips */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginBottom: 10 }}>
          {v.fuel_type ? (
            <View style={{ backgroundColor: "#f3f4f6", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 }}>
              <Text style={{ fontSize: 9, fontWeight: "700", color: "#6b7280" }}>{v.fuel_type}</Text>
            </View>
          ) : null}
          {v.transmission ? (
            <View style={{ backgroundColor: "#f3f4f6", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 }}>
              <Text style={{ fontSize: 9, fontWeight: "700", color: "#6b7280" }}>{v.transmission}</Text>
            </View>
          ) : null}
          {v.year ? (
            <View style={{ backgroundColor: "#f3f4f6", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 }}>
              <Text style={{ fontSize: 9, fontWeight: "700", color: "#6b7280" }}>{v.year}</Text>
            </View>
          ) : null}
        </View>

        {/* Color dots */}
        {colors.length > 0 && (
          <View style={{ flexDirection: "row", gap: 4, marginBottom: 10 }}>
            {colors.slice(0, 4).map(c => (
              <View
                key={c}
                style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: colorHex(c), borderWidth: 1, borderColor: "#e5e7eb" }}
              />
            ))}
            {colors.length > 4 && (
              <Text style={{ fontSize: 10, color: "#9ca3af", lineHeight: 14 }}>+{colors.length - 4}</Text>
            )}
          </View>
        )}

        {/* View Details button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.navigate("VehicleDetail", { vehicle: v })}
          style={{ backgroundColor: "#1a3a6b", borderRadius: 10, paddingVertical: 9, alignItems: "center" }}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: "#fff" }}>View Details</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

export default function AllVehiclesScreen({ navigation }) {
  const [vehicles, setVehicles]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]         = useState("");
  const [typeFilter, setTypeFilter] = useState("All");

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await client.get("/api/vehicles?status=available");
      setVehicles(res.data);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, []);

  const types = ["All", ...Array.from(new Set(vehicles.map(v => v.type).filter(Boolean)))];
  const filtered = vehicles.filter(
    v => (typeFilter === "All" || v.type === typeFilter) &&
         (!search || v.model?.toLowerCase().includes(search.toLowerCase()))
  );

  // Pair items for 2-column layout
  const pairs = [];
  for (let i = 0; i < filtered.length; i += 2) {
    pairs.push(filtered.slice(i, i + 2));
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }}>

      {/* ── Header with embedded search ── */}
      <View style={{ backgroundColor: "#1a3a6b", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 }}>
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 14 }}>
          <TouchableOpacity activeOpacity={0.75} onPress={() => navigation.goBack()} style={{ marginRight: 12, padding: 4 }}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#fff", fontSize: 20, fontWeight: "800" }}>All Vehicles</Text>
            {!loading && (
              <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: 12, marginTop: 1 }}>
                {filtered.length} {filtered.length === 1 ? "vehicle" : "vehicles"} available
              </Text>
            )}
          </View>
        </View>

        {/* Search bar inside header */}
        <View style={{
          flexDirection: "row", alignItems: "center",
          backgroundColor: "#fff", borderRadius: 14,
          paddingHorizontal: 14, height: 46,
        }}>
          <Ionicons name="search-outline" size={17} color="#9ca3af" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search by model name…"
            placeholderTextColor="#9ca3af"
            style={{ flex: 1, marginLeft: 10, fontSize: 14, color: "#111827" }}
          />
          {search ? (
            <TouchableOpacity activeOpacity={0.75} onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#9ca3af" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* ── Filter chips ── */}
      <View style={{ backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#f3f4f6" }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8 }}
        >
          {types.map(t => (
            <TouchableOpacity
              key={t}
              activeOpacity={0.75}
              onPress={() => setTypeFilter(t)}
              style={{
                paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20,
                backgroundColor: typeFilter === t ? "#1a3a6b" : "#fff",
                borderWidth: 1.5,
                borderColor: typeFilter === t ? "#1a3a6b" : "#e5e7eb",
              }}
            >
              <Text style={{
                fontSize: 12, fontWeight: "700",
                color: typeFilter === t ? "#fff" : "#6b7280",
              }}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* ── Content ── */}
      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#1a3a6b" />
          <Text style={{ marginTop: 12, fontSize: 13, color: "#9ca3af" }}>Loading vehicles…</Text>
        </View>
      ) : (
        <FlatList
          data={pairs}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#1a3a6b" colors={["#1a3a6b"]} />
          }
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 72 }}>
              <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
                <Ionicons name="car-outline" size={44} color="#1a3a6b" />
              </View>
              <Text style={{ fontSize: 17, fontWeight: "800", color: "#111827", marginBottom: 6 }}>No vehicles found</Text>
              <Text style={{ fontSize: 13, color: "#9ca3af", textAlign: "center", lineHeight: 20, marginBottom: 24, paddingHorizontal: 32 }}>
                {search ? `No results for "${search}". Try a different search.` : "No vehicles match the selected filter."}
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => { setSearch(""); setTypeFilter("All"); load(); }}
                style={{ backgroundColor: "#1a3a6b", borderRadius: 14, paddingHorizontal: 28, paddingVertical: 13 }}
              >
                <Text style={{ color: "#fff", fontWeight: "700", fontSize: 14 }}>Refresh</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item: pair }) => (
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              {pair.map(v => <VehicleCard key={v.id} v={v} navigation={navigation} />)}
              {/* Spacer if odd number */}
              {pair.length === 1 && <View style={{ width: CARD_WIDTH }} />}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}
