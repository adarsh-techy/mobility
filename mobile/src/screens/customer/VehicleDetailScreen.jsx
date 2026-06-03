import { useEffect, useState } from "react";
import {
  View, Text, ScrollView, Image, TouchableOpacity,
  ActivityIndicator, Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import client from "../../api/client";
import { API_BASE_URL } from "../../config";

const { width } = Dimensions.get("window");

const SHADOW = {
  shadowColor: "#000",
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 3,
};

const COLOR_MAP = {
  white: "#f5f5f5", pearl: "#f0f0f0", ivory: "#fffff0", glacier: "#e8eff5",
  black: "#1a1a1a", midnight: "#0d0d0d", jet: "#222",
  silver: "#c0c0c0", chrome: "#d4d4d4", metallic: "#b0b8c0",
  red: "#c0392b", flame: "#e74c3c", crimson: "#a93226",
  blue: "#1a3a6b", navy: "#001f5b", ocean: "#2980b9",
  grey: "#95a5a6", granite: "#6d7f8e", steel: "#808b96",
  green: "#27ae60", olive: "#556b2f", teal: "#16a085",
  orange: "#e67e22", amber: "#f39c12",
  maroon: "#800000", burgundy: "#800020", brown: "#8B4513",
};

function colorHex(name = "") {
  const l = name.toLowerCase();
  for (const [k, v] of Object.entries(COLOR_MAP)) if (l.includes(k)) return v;
  return "#d1d5db";
}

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

function getFeatures(v) {
  try {
    const f = typeof v.features === "object" ? v.features : JSON.parse(v.features || "{}");
    return Object.entries(f).filter(([, val]) => val && val !== false && val !== "false");
  } catch { return []; }
}

const FUEL_OPTIONS = ["Petrol", "Diesel", "Electric", "CNG"];
const TRANS_OPTIONS = ["Manual", "Automatic"];

const SPEC_ICONS = {
  "Engine":       "settings-outline",
  "Fuel Type":    "flame-outline",
  "Transmission": "git-merge-outline",
  "Year":         "calendar-outline",
  "Body Type":    "car-outline",
  "Registration": "document-text-outline",
};

export default function VehicleDetailScreen({ route, navigation }) {
  const { vehicle: initV } = route.params || {};
  const [vehicle, setVehicle]   = useState(initV || {});
  const [images, setImages]     = useState(initV?.image_url ? [{ url: initV.image_url, color: null, is_primary: true }] : []);
  const [heroImg, setHeroImg]   = useState(initV?.image_url || null);
  const [fuelType, setFuelType]           = useState(initV?.fuel_type || "Petrol");
  const [transmission, setTransmission]   = useState(initV?.transmission || "Manual");
  const [selectedColor, setSelectedColor] = useState(null);
  const [activeTab, setActiveTab]         = useState("features");
  const [fetching, setFetching]           = useState(false);

  function imageForColor(imgs, colorName) {
    if (!colorName || !imgs.length) return null;
    const lo = colorName.toLowerCase();
    return imgs.find(i => i.color && i.color.toLowerCase().includes(lo))
        || imgs.find(i => i.color && lo.includes(i.color.toLowerCase()))
        || null;
  }

  useEffect(() => {
    if (!initV?.id) return;
    setFetching(true);
    client.get(`/api/vehicles/${initV.id}`)
      .then(res => {
        const v = res.data;
        setVehicle(v);
        const imgs = (v.images || []).filter(i => i.url);
        if (imgs.length) {
          setImages(imgs);
          const primary = imgs.find(i => i.is_primary) || imgs[0];
          setHeroImg(primary.url);
        } else if (v.image_url) {
          setImages([{ url: v.image_url, color: null, is_primary: true }]);
          setHeroImg(v.image_url);
        }
        let cols = getColors(v);
        if (!cols.length) {
          cols = [...new Set(imgs.filter(i => i.color).map(i => i.color))];
        }
        if (cols.length) {
          setSelectedColor(cols[0]);
          const match = imageForColor(imgs, cols[0]);
          if (match) setHeroImg(match.url);
        }
        setFuelType(v.fuel_type || "Petrol");
        setTransmission(v.transmission || "Manual");
      })
      .catch(() => {})
      .finally(() => setFetching(false));
  }, [initV?.id]);

  const vehicleColors = (() => {
    const c = getColors(vehicle);
    if (c.length) return c;
    return [...new Set(images.filter(i => i.color).map(i => i.color))];
  })();

  const features = getFeatures(vehicle);
  const availableFuel = FUEL_OPTIONS.filter(f =>
    f === (vehicle.fuel_type || "Petrol") || vehicle[`has_${f.toLowerCase()}`]
  );
  const fuels = availableFuel.length > 1 ? availableFuel : ["Petrol", "Diesel"];

  const stripImages = (() => {
    if (!selectedColor) return images;
    const lo = selectedColor.toLowerCase();
    const tagged = images.filter(
      i => i.color && (i.color.toLowerCase().includes(lo) || lo.includes(i.color.toLowerCase()))
    );
    return tagged.length > 0 ? tagged : images;
  })();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }} edges={["bottom"]}>
      <View style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>

          {/* ── Hero image (260px, full bleed, back btn overlaid) ── */}
          <View style={{ width, height: 260, backgroundColor: "#e6f0fa" }}>
            {fetching ? (
              <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                <ActivityIndicator color="#1a3a6b" size="large" />
              </View>
            ) : imgUri(heroImg) ? (
              <Image source={{ uri: imgUri(heroImg) }} style={{ width, height: 260 }} resizeMode="cover" />
            ) : (
              <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="car-outline" size={80} color="#1a3a6b" />
              </View>
            )}

            {/* Back button — absolute overlay */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => navigation.goBack()}
              style={{
                position: "absolute", top: 16, left: 16,
                width: 40, height: 40, borderRadius: 20,
                backgroundColor: "rgba(0,0,0,0.30)",
                alignItems: "center", justifyContent: "center",
              }}
            >
              <Ionicons name="chevron-back" size={22} color="#fff" />
            </TouchableOpacity>

            {/* Open booking badge */}
            <View style={{
              position: "absolute", top: 16, right: 16,
              backgroundColor: "rgba(0,0,0,0.30)", borderRadius: 8,
              paddingHorizontal: 10, paddingVertical: 5,
            }}>
              <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800", letterSpacing: 0.4 }}>BOOKING OPEN</Text>
            </View>
          </View>

          {/* ── Model name + badges ── */}
          <View style={{ backgroundColor: "#fff", paddingHorizontal: 20, paddingTop: 20, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: "#f3f4f6" }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={{ fontSize: 24, fontWeight: "800", color: "#111827", lineHeight: 30 }}>{vehicle.model || "—"}</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                  {vehicle.year ? (
                    <View style={{ backgroundColor: "#f3f4f6", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}>
                      <Text style={{ fontSize: 11, fontWeight: "700", color: "#374151" }}>{vehicle.year}</Text>
                    </View>
                  ) : null}
                  {vehicle.type ? (
                    <View style={{ backgroundColor: "#e6f0fa", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}>
                      <Text style={{ fontSize: 11, fontWeight: "700", color: "#1a3a6b" }}>{vehicle.type}</Text>
                    </View>
                  ) : null}
                  {vehicle.engine ? (
                    <View style={{ backgroundColor: "#f3f4f6", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}>
                      <Text style={{ fontSize: 11, fontWeight: "700", color: "#374151" }}>{vehicle.engine}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ fontSize: 22, fontWeight: "800", color: "#1a3a6b" }}>{fmt(vehicle.price)}</Text>
                <Text style={{ fontSize: 10, color: "#9ca3af", marginTop: 3 }}>Ex-showroom, Kochi</Text>
              </View>
            </View>
          </View>

          {/* ── Configuration card ── */}
          <View style={{ backgroundColor: "#fff", marginTop: 10, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 8, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "#f3f4f6" }}>

            {/* Choose Colour */}
            <View style={{ marginBottom: 24 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <Text style={{ fontSize: 11, fontWeight: "800", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.2 }}>
                  Choose Colour
                </Text>
                {selectedColor ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colorHex(selectedColor), borderWidth: 1, borderColor: "#e5e7eb" }} />
                    <Text style={{ fontSize: 12, fontWeight: "700", color: "#1a3a6b" }}>{selectedColor}</Text>
                  </View>
                ) : null}
              </View>
              {vehicleColors.length > 0 ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
                  {vehicleColors.map(c => {
                    const colorImg = imageForColor(images, c);
                    const isSelected = selectedColor === c;
                    const hex = colorHex(c);
                    return (
                      <TouchableOpacity
                        key={c}
                        activeOpacity={0.75}
                        onPress={() => {
                          setSelectedColor(c);
                          if (colorImg) setHeroImg(colorImg.url);
                        }}
                        style={{ alignItems: "center", gap: 7 }}
                      >
                        <View style={{
                          width: 56, height: 44, borderRadius: 12,
                          overflow: "hidden",
                          borderWidth: isSelected ? 2.5 : 1.5,
                          borderColor: isSelected ? "#1a3a6b" : "#e5e7eb",
                        }}>
                          {colorImg ? (
                            <Image source={{ uri: imgUri(colorImg.url) }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
                          ) : (
                            <View style={{ flex: 1, backgroundColor: hex }} />
                          )}
                        </View>
                        {/* Hex swatch dot below */}
                        <View style={{ alignItems: "center", gap: 3 }}>
                          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: hex, borderWidth: 1, borderColor: "#e5e7eb" }} />
                          <Text style={{ fontSize: 9, fontWeight: isSelected ? "800" : "600", color: isSelected ? "#1a3a6b" : "#6b7280" }} numberOfLines={1}>
                            {c}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <Text style={{ fontSize: 13, color: "#9ca3af" }}>No colour options available.</Text>
              )}
            </View>

            {/* Thumbnail strip */}
            {stripImages.length > 1 && (
              <View style={{ marginBottom: 24 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  {stripImages.map((img, i) => (
                    <TouchableOpacity activeOpacity={0.75} key={i} onPress={() => setHeroImg(img.url)}>
                      <Image
                        source={{ uri: imgUri(img.url) }}
                        style={{
                          width: 80, height: 60, borderRadius: 10,
                          borderWidth: heroImg === img.url ? 2.5 : 1.5,
                          borderColor: heroImg === img.url ? "#1a3a6b" : "#e5e7eb",
                        }}
                        resizeMode="cover"
                      />
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Fuel Type — toggle pills */}
            <View style={{ marginBottom: 22 }}>
              <Text style={{ fontSize: 11, fontWeight: "800", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 12 }}>
                Fuel Type
              </Text>
              <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
                {fuels.map(f => (
                  <TouchableOpacity
                    key={f}
                    activeOpacity={0.75}
                    onPress={() => setFuelType(f)}
                    style={{
                      paddingHorizontal: 20, paddingVertical: 10,
                      borderRadius: 24, borderWidth: 1.5,
                      borderColor: fuelType === f ? "#1a3a6b" : "#e5e7eb",
                      backgroundColor: fuelType === f ? "#1a3a6b" : "#f9fafb",
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: "700", color: fuelType === f ? "#fff" : "#6b7280" }}>{f}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Transmission — toggle pills */}
            <View style={{ marginBottom: 22 }}>
              <Text style={{ fontSize: 11, fontWeight: "800", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 12 }}>
                Transmission
              </Text>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {TRANS_OPTIONS.map(t => (
                  <TouchableOpacity
                    key={t}
                    activeOpacity={0.75}
                    onPress={() => setTransmission(t)}
                    style={{
                      paddingHorizontal: 20, paddingVertical: 10,
                      borderRadius: 24, borderWidth: 1.5,
                      borderColor: transmission === t ? "#1a3a6b" : "#e5e7eb",
                      backgroundColor: transmission === t ? "#1a3a6b" : "#f9fafb",
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: "700", color: transmission === t ? "#fff" : "#6b7280" }}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

          </View>

          {/* ── Pricing note ── */}
          <View style={{
            flexDirection: "row", alignItems: "flex-start",
            backgroundColor: "#eff6ff", marginHorizontal: 16, marginTop: 16,
            borderRadius: 14, padding: 14, gap: 10,
            borderWidth: 1, borderColor: "#dbeafe",
          }}>
            <Ionicons name="information-circle-outline" size={16} color="#3b82f6" style={{ marginTop: 1 }} />
            <Text style={{ flex: 1, fontSize: 12, color: "#1e40af", lineHeight: 18 }}>
              Pricing shown is ex-showroom for Kochi. Enable location for accurate local pricing.
            </Text>
          </View>

          {/* ── Features / Specs tab card ── */}
          <View style={{ backgroundColor: "#fff", marginTop: 16, marginHorizontal: 16, borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: "#f3f4f6", marginBottom: 8, ...SHADOW }}>
            {/* Tab bar */}
            <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#f3f4f6" }}>
              {["features", "specifications"].map(tab => (
                <TouchableOpacity
                  key={tab}
                  activeOpacity={0.75}
                  onPress={() => setActiveTab(tab)}
                  style={{
                    flex: 1, paddingVertical: 16, alignItems: "center",
                    borderBottomWidth: 3,
                    borderBottomColor: activeTab === tab ? "#1a3a6b" : "transparent",
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "700", color: activeTab === tab ? "#1a3a6b" : "#9ca3af" }}>
                    {tab === "features" ? "Features" : "Specifications"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ padding: 18 }}>
              {activeTab === "features" ? (
                features.length > 0 ? (
                  <View style={{ gap: 14 }}>
                    {features.map(([key, val]) => (
                      <View key={key} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                        <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: "#e6f0fa", alignItems: "center", justifyContent: "center" }}>
                          <Ionicons name="checkmark" size={15} color="#1a3a6b" />
                        </View>
                        <Text style={{ fontSize: 13, color: "#374151", flex: 1, textTransform: "capitalize" }}>
                          {key.replace(/_/g, " ")}{typeof val === "string" && val !== "true" ? `: ${val}` : ""}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={{ fontSize: 13, color: vehicle.description ? "#374151" : "#9ca3af", lineHeight: 20 }}>
                    {vehicle.description || "No features listed."}
                  </Text>
                )
              ) : (
                <View>
                  {[
                    ["Engine",       vehicle.engine || "—"],
                    ["Fuel Type",    fuelType],
                    ["Transmission", transmission],
                    ["Year",         vehicle.year ? String(vehicle.year) : "—"],
                    ["Body Type",    vehicle.type || "—"],
                    ["Registration", vehicle.registration_number || "—"],
                  ].map(([label, value], i, arr) => (
                    <View
                      key={label}
                      style={{
                        flexDirection: "row", alignItems: "center",
                        paddingVertical: 14,
                        borderBottomWidth: i < arr.length - 1 ? 1 : 0,
                        borderBottomColor: "#f3f4f6",
                        gap: 12,
                      }}
                    >
                      <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: "#f3f4f6", alignItems: "center", justifyContent: "center" }}>
                        <Ionicons name={SPEC_ICONS[label] || "information-circle-outline"} size={16} color="#6b7280" />
                      </View>
                      <Text style={{ fontSize: 13, color: "#6b7280", flex: 1 }}>{label}</Text>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: "#111827" }}>{value}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>

        </ScrollView>

        {/* ── Sticky bottom bar: price left + Book Now right ── */}
        <View style={{
          position: "absolute", bottom: 0, left: 0, right: 0,
          backgroundColor: "#fff",
          borderTopWidth: 1, borderTopColor: "#f3f4f6",
          paddingHorizontal: 20, paddingVertical: 14,
          flexDirection: "row", alignItems: "center", gap: 16,
        }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, color: "#9ca3af", fontWeight: "600" }}>Ex-showroom price</Text>
            <Text style={{ fontSize: 20, fontWeight: "800", color: "#1a3a6b", marginTop: 2 }}>{fmt(vehicle.price)}</Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate("BookNow", { vehicle, color: selectedColor || "", fuelType, transmission, selectedImage: heroImg })}
            style={{ backgroundColor: "#1a3a6b", borderRadius: 16, paddingVertical: 16, paddingHorizontal: 28, alignItems: "center" }}
          >
            <Text style={{ color: "#fff", fontSize: 15, fontWeight: "800" }}>Book Now</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
