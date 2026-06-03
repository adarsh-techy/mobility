import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import client from "../api/client";

export default function LoginScreen() {
  const { login } = useAuth();
  const [tab, setTab]             = useState("login");
  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [name, setName]           = useState("");
  const [showPwd, setShowPwd]     = useState(false);
  const [loading, setLoading]     = useState(false);
  const [focusedField, setFocused] = useState(null);

  function switchTab(t) {
    setTab(t);
    setEmail("");
    setPassword("");
    setName("");
    setFocused(null);
  }

  async function handleLogin() {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Required", "Enter email and password.");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (err) {
      Alert.alert("Login failed", err.response?.data?.error || "Check your credentials.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister() {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert("Required", "All fields are required.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Weak password", "Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    try {
      await client.post("/api/auth/register", {
        name:     name.trim(),
        email:    email.trim().toLowerCase(),
        password,
      });
      Alert.alert("Account created!", "Please sign in with your credentials.", [
        { text: "Sign In", onPress: () => switchTab("login") },
      ]);
    } catch (err) {
      Alert.alert("Registration failed", err.response?.data?.error || "Try again.");
    } finally {
      setLoading(false);
    }
  }

  function InputField({ fieldKey, icon, placeholder, value, onChangeText, secureTextEntry, keyboardType, autoCapitalize, autoCorrect, rightElement }) {
    const focused = focusedField === fieldKey;
    return (
      <View style={{
        flexDirection: "row", alignItems: "center",
        backgroundColor: "#fff",
        borderWidth: focused ? 1.5 : 1,
        borderColor: focused ? "#2a5298" : "#e5e7eb",
        borderRadius: 14,
        paddingHorizontal: 16,
        height: 52,
        shadowColor: focused ? "#2a5298" : "transparent",
        shadowOpacity: focused ? 0.12 : 0,
        shadowRadius: focused ? 6 : 0,
        shadowOffset: { width: 0, height: 2 },
      }}>
        <Ionicons name={icon} size={18} color={focused ? "#2a5298" : "#9ca3af"} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize || "none"}
          autoCorrect={autoCorrect !== undefined ? autoCorrect : false}
          onFocus={() => setFocused(fieldKey)}
          onBlur={() => setFocused(null)}
          style={{ flex: 1, marginLeft: 10, fontSize: 15, color: "#111827" }}
        />
        {rightElement}
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#1a3a6b" }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── Brand header ── */}
          <View style={{ alignItems: "center", paddingTop: 56, paddingBottom: 40, paddingHorizontal: 24 }}>
            {/* Outer glow ring */}
            <View style={{
              width: 108, height: 108, borderRadius: 54,
              borderWidth: 1.5,
              borderColor: "rgba(255,255,255,0.15)",
              alignItems: "center", justifyContent: "center",
              marginBottom: 24,
            }}>
              {/* Inner ring */}
              <View style={{
                width: 88, height: 88, borderRadius: 44,
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.25)",
                backgroundColor: "rgba(255,255,255,0.12)",
                alignItems: "center", justifyContent: "center",
              }}>
                <Ionicons name="car-sport" size={42} color="#fff" />
              </View>
            </View>

            <Text style={{
              color: "#fff",
              fontSize: 32,
              fontWeight: "800",
              letterSpacing: -1,
              marginBottom: 6,
            }}>
              QNL Mobility
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: "rgba(147,197,253,0.7)" }} />
              <Text style={{ color: "rgba(147,197,253,0.9)", fontSize: 13, fontWeight: "500" }}>
                Tata Motors Authorised Dealer · Kochi, Kerala
              </Text>
              <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: "rgba(147,197,253,0.7)" }} />
            </View>
          </View>

          {/* ── White card ── */}
          <View style={{
            backgroundColor: "#fff",
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            paddingHorizontal: 24,
            paddingTop: 36,
            paddingBottom: 48,
            flexGrow: 1,
          }}>
            {/* Tab switcher — pill style */}
            <View style={{
              flexDirection: "row",
              backgroundColor: "#f1f5f9",
              borderRadius: 18,
              padding: 4,
              marginBottom: 32,
            }}>
              {[["login", "Sign In"], ["register", "Register"]].map(([key, label]) => (
                <TouchableOpacity
                  key={key}
                  onPress={() => switchTab(key)}
                  activeOpacity={0.75}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 14,
                    alignItems: "center",
                    backgroundColor: tab === key ? "#1a3a6b" : "transparent",
                    shadowColor: tab === key ? "#1a3a6b" : "transparent",
                    shadowOpacity: tab === key ? 0.25 : 0,
                    shadowRadius: tab === key ? 8 : 0,
                    shadowOffset: { width: 0, height: 3 },
                    elevation: tab === key ? 4 : 0,
                  }}
                >
                  <Text style={{
                    fontSize: 14,
                    fontWeight: "700",
                    color: tab === key ? "#fff" : "#6b7280",
                    letterSpacing: 0.1,
                  }}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Name field (register only) */}
            {tab === "register" && (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
                  Full Name
                </Text>
                <InputField
                  fieldKey="name"
                  icon="person-outline"
                  placeholder="Your full name"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  autoCorrect={false}
                />
              </View>
            )}

            {/* Email */}
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
                Email
              </Text>
              <InputField
                fieldKey="email"
                icon="mail-outline"
                placeholder="you@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            {/* Password */}
            <View style={{ marginBottom: 32 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
                Password
              </Text>
              <InputField
                fieldKey="password"
                icon="lock-closed-outline"
                placeholder={tab === "register" ? "Min. 6 characters" : "Your password"}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPwd}
                autoCapitalize="none"
                rightElement={
                  <TouchableOpacity
                    onPress={() => setShowPwd(v => !v)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons
                      name={showPwd ? "eye-off-outline" : "eye-outline"}
                      size={18}
                      color={focusedField === "password" ? "#2a5298" : "#9ca3af"}
                    />
                  </TouchableOpacity>
                }
              />
            </View>

            {/* Submit button */}
            <TouchableOpacity
              onPress={tab === "login" ? handleLogin : handleRegister}
              disabled={loading}
              activeOpacity={0.8}
              style={{
                backgroundColor: loading ? "#6b8dc9" : "#1a3a6b",
                borderRadius: 18,
                height: 56,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 20,
                shadowColor: "#1a3a6b",
                shadowOpacity: 0.3,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
                elevation: 6,
              }}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16, letterSpacing: 0.2 }}>
                  {tab === "login" ? "Sign In" : "Create Account"}
                </Text>
              )}
            </TouchableOpacity>

            {/* Footer note */}
            <View style={{ alignItems: "center", gap: 4 }}>
              <Text style={{ textAlign: "center", fontSize: 12, color: "#9ca3af" }}>
                Drivers: use your dealer-issued credentials
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}>
                <View style={{ width: 16, height: 1, backgroundColor: "#e5e7eb" }} />
                <Ionicons name="shield-checkmark-outline" size={12} color="#d1d5db" />
                <View style={{ width: 16, height: 1, backgroundColor: "#e5e7eb" }} />
              </View>
              <Text style={{ textAlign: "center", fontSize: 11, color: "#d1d5db" }}>
                Secured by QNL Mobility Platform
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
