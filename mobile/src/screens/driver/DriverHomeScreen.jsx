import { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, TouchableOpacity, Image,
  ActivityIndicator, RefreshControl, Alert, TextInput,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import client from "../../api/client";

const STATUS_META = {
  pending:    { label: "Awaiting Acceptance", color: "#f59e0b", bg: "#fffbeb" },
  accepted:   { label: "Ready for Pickup",    color: "#3b82f6", bg: "#eff6ff" },
  in_transit: { label: "En Route",            color: "#f97316", bg: "#fff7ed" },
  completed:  { label: "Delivered",           color: "#10b981", bg: "#ecfdf5" },
};

const STEPS = [
  { key: "accepted",   icon: "checkmark-circle",   label: "Accepted"  },
  { key: "in_transit", icon: "car-sport",           label: "Picked Up" },
  { key: "completed",  icon: "flag",                label: "Delivered" },
];

function stepIndex(status) {
  if (status === "accepted")   return 0;
  if (status === "in_transit") return 1;
  if (status === "completed")  return 2;
  return -1;
}

function ProgressBar({ status }) {
  const active = stepIndex(status);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 4 }}>
      {STEPS.map((step, i) => {
        const done    = i <= active;
        const current = i === active;
        return (
          <View key={step.key} style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
            <View style={{ flex: 1, alignItems: "center" }}>
              <View style={{
                width: current ? 40 : 34,
                height: current ? 40 : 34,
                borderRadius: current ? 20 : 17,
                backgroundColor: done ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.12)",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 4,
                shadowColor: done ? "#000" : "transparent",
                shadowOpacity: done ? 0.15 : 0,
                shadowRadius: 4,
                elevation: done ? 2 : 0,
              }}>
                <Ionicons
                  name={step.icon}
                  size={current ? 20 : 16}
                  color={done ? "#1a3a6b" : "rgba(255,255,255,0.25)"}
                />
              </View>
              <Text style={{
                fontSize: 9,
                fontWeight: "800",
                letterSpacing: 0.5,
                textAlign: "center",
                color: done ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.25)",
                textTransform: "uppercase",
              }}>
                {step.label}
              </Text>
            </View>
            {i < STEPS.length - 1 && (
              <View style={{
                height: 2,
                flex: 1,
                marginHorizontal: 4,
                marginBottom: 20,
                borderRadius: 1,
                backgroundColor: i < active ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.15)",
              }} />
            )}
          </View>
        );
      })}
    </View>
  );
}

function TaskCard({ task, userId, actionLoading, onAction }) {
  const meta = STATUS_META[task.status] || STATUS_META.pending;
  const isUrgent = task.priority === "urgent";

  return (
    <View style={{
      borderRadius: 20,
      overflow: "hidden",
      marginBottom: 16,
      backgroundColor: "#fff",
      shadowColor: "#000",
      shadowOpacity: 0.06,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 3,
      borderWidth: 1,
      borderColor: "#f1f5f9",
    }}>
      {/* Urgent banner — full width, very prominent */}
      {isUrgent && (
        <View style={{
          backgroundColor: "#ef4444",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: 7,
          gap: 6,
        }}>
          <Ionicons name="warning" size={14} color="#fff" />
          <Text style={{ color: "#fff", fontSize: 11, fontWeight: "900", letterSpacing: 1.5, textTransform: "uppercase" }}>
            Urgent Delivery
          </Text>
          <Ionicons name="warning" size={14} color="#fff" />
        </View>
      )}

      {/* Header strip */}
      <View style={{ backgroundColor: "#1a3a6b", paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <View style={{
            backgroundColor: "rgba(255,255,255,0.12)",
            borderRadius: 6,
            paddingHorizontal: 8,
            paddingVertical: 3,
          }}>
            <Text style={{ color: "#93c5fd", fontSize: 10, fontWeight: "800", letterSpacing: 1, fontFamily: "monospace" }}>
              TASK #{String(task.id).padStart(4, "0")}
            </Text>
          </View>
          <View style={{ backgroundColor: meta.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 }}>
            <Text style={{ color: meta.color, fontSize: 10, fontWeight: "800" }}>{meta.label}</Text>
          </View>
        </View>
        <ProgressBar status={task.status} />
      </View>

      <View style={{ padding: 16, gap: 12 }}>
        {/* Vehicle */}
        <View style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          backgroundColor: "#f8fafc",
          borderRadius: 14,
          padding: 12,
          borderWidth: 1,
          borderColor: "#f1f5f9",
        }}>
          {task.image_url ? (
            <Image source={{ uri: task.image_url }} style={{ width: 80, height: 56, borderRadius: 10 }} resizeMode="cover" />
          ) : (
            <View style={{
              width: 80, height: 56, borderRadius: 10,
              backgroundColor: "#e6f0fa",
              alignItems: "center", justifyContent: "center",
            }}>
              <Ionicons name="car-outline" size={28} color="#1a3a6b" />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: "800", color: "#111827" }}>
              {task.vehicle_model || "Vehicle"}
            </Text>
            {task.registration_number ? (
              <View style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 4,
                backgroundColor: "#f1f5f9",
                borderRadius: 6,
                paddingHorizontal: 8,
                paddingVertical: 3,
                alignSelf: "flex-start",
              }}>
                <Text style={{ fontSize: 11, color: "#64748b", fontFamily: "monospace", fontWeight: "700" }}>
                  {task.registration_number}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Route — visual FROM → TO */}
        <View style={{ gap: 0 }}>
          {/* FROM */}
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
            <View style={{ alignItems: "center", width: 32 }}>
              <View style={{
                width: 32, height: 32, borderRadius: 16,
                backgroundColor: "#e6f0fa",
                alignItems: "center", justifyContent: "center",
              }}>
                <Ionicons name="business" size={15} color="#1a3a6b" />
              </View>
              {/* Dotted connector line */}
              <View style={{ width: 2, flex: 1, minHeight: 28, marginTop: 2 }}>
                {[...Array(4)].map((_, i) => (
                  <View key={i} style={{
                    width: 2, height: 5, backgroundColor: "#cbd5e1",
                    borderRadius: 1, marginBottom: 3, alignSelf: "center",
                  }} />
                ))}
              </View>
            </View>
            <View style={{
              flex: 1,
              backgroundColor: "#f8fafc",
              borderRadius: 12,
              padding: 10,
              borderWidth: 1,
              borderColor: "#e2e8f0",
              marginBottom: 4,
            }}>
              <Text style={{ fontSize: 9, fontWeight: "800", color: "#94a3b8", letterSpacing: 1, textTransform: "uppercase" }}>
                Pickup From
              </Text>
              <Text style={{ fontSize: 13, fontWeight: "700", color: "#1e293b", marginTop: 2 }}>
                {task.from_yard_name || "Yard"}
              </Text>
              {task.from_yard_location ? (
                <Text style={{ fontSize: 11, color: "#94a3b8", marginTop: 1 }}>{task.from_yard_location}</Text>
              ) : null}
            </View>
          </View>

          {/* TO */}
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
            <View style={{ width: 32, alignItems: "center" }}>
              <View style={{
                width: 32, height: 32, borderRadius: 16,
                backgroundColor: "#ecfdf5",
                alignItems: "center", justifyContent: "center",
              }}>
                <Ionicons name="location" size={15} color="#10b981" />
              </View>
            </View>
            <View style={{
              flex: 1,
              backgroundColor: "#f0fdf4",
              borderRadius: 12,
              padding: 10,
              borderWidth: 1,
              borderColor: "#bbf7d0",
            }}>
              <Text style={{ fontSize: 9, fontWeight: "800", color: "#6ee7b7", letterSpacing: 1, textTransform: "uppercase" }}>
                Deliver To
              </Text>
              <Text style={{ fontSize: 13, fontWeight: "700", color: "#064e3b", marginTop: 2 }}>
                {task.to_showroom}
              </Text>
            </View>
          </View>
        </View>

        {/* Notes */}
        {task.notes ? (
          <View style={{
            backgroundColor: "#fffbeb",
            borderWidth: 1,
            borderColor: "#fde68a",
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 10,
            flexDirection: "row",
            gap: 8,
            alignItems: "flex-start",
          }}>
            <Ionicons name="document-text-outline" size={14} color="#b45309" style={{ marginTop: 1 }} />
            <Text style={{ fontSize: 12, color: "#92400e", fontStyle: "italic", flex: 1, lineHeight: 17 }}>
              {task.notes}
            </Text>
          </View>
        ) : null}

        {/* Action buttons — 56px tall with arrow icon */}
        {task.status === "pending" && (
          <TouchableOpacity
            onPress={() => onAction(task.id, "accept")}
            disabled={!!actionLoading}
            activeOpacity={0.8}
            style={{
              backgroundColor: "#1a3a6b",
              height: 56,
              borderRadius: 16,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              paddingHorizontal: 20,
              opacity: actionLoading ? 0.6 : 1,
              shadowColor: "#1a3a6b",
              shadowOpacity: 0.3,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 4 },
              elevation: 4,
            }}
          >
            {actionLoading === `${task.id}-accept` ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14, marginLeft: 8, flex: 1 }}>
                  Accept Task
                </Text>
                <Ionicons name="arrow-forward" size={18} color="rgba(255,255,255,0.6)" />
              </>
            )}
          </TouchableOpacity>
        )}

        {task.status === "accepted" && (
          <TouchableOpacity
            onPress={() => onAction(task.id, "pickup")}
            disabled={!!actionLoading}
            activeOpacity={0.8}
            style={{
              backgroundColor: "#f97316",
              height: 56,
              borderRadius: 16,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              paddingHorizontal: 20,
              opacity: actionLoading ? 0.6 : 1,
              shadowColor: "#f97316",
              shadowOpacity: 0.3,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 4 },
              elevation: 4,
            }}
          >
            {actionLoading === `${task.id}-pickup` ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="car-outline" size={20} color="#fff" />
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14, marginLeft: 8, flex: 1 }}>
                  Confirm Pickup from Yard
                </Text>
                <Ionicons name="arrow-forward" size={18} color="rgba(255,255,255,0.6)" />
              </>
            )}
          </TouchableOpacity>
        )}

        {task.status === "in_transit" && (
          <TouchableOpacity
            onPress={() => onAction(task.id, "complete")}
            disabled={!!actionLoading}
            activeOpacity={0.8}
            style={{
              backgroundColor: "#10b981",
              height: 56,
              borderRadius: 16,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              paddingHorizontal: 20,
              opacity: actionLoading ? 0.6 : 1,
              shadowColor: "#10b981",
              shadowOpacity: 0.3,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 4 },
              elevation: 4,
            }}
          >
            {actionLoading === `${task.id}-complete` ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-done-outline" size={20} color="#fff" />
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14, marginLeft: 8, flex: 1 }}>
                  Arrived at Showroom
                </Text>
                <Ionicons name="arrow-forward" size={18} color="rgba(255,255,255,0.6)" />
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export default function DriverHomeScreen() {
  const { user } = useAuth();
  const [tasks, setTasks]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [tab, setTab]                   = useState("mine");
  const [location, setLocation]         = useState(user?.location || "");
  const [savedLoc, setSavedLoc]         = useState(user?.location || "");
  const [savingLoc, setSavingLoc]       = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await client.get("/api/driver/tasks");
      setTasks(res.data);
    } catch (err) {
      if (!silent) Alert.alert("Connection error", "Could not load tasks. Check your network.");
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, []);

  async function saveLocation() {
    if (!location.trim() || location === savedLoc) return;
    setSavingLoc(true);
    try {
      await client.patch("/api/driver/location", { location });
      setSavedLoc(location);
    } catch {
      Alert.alert("Error", "Failed to update location.");
    } finally {
      setSavingLoc(false);
    }
  }

  async function handleAction(taskId, action) {
    setActionLoading(`${taskId}-${action}`);
    try {
      await client.patch(`/api/driver/tasks/${taskId}/${action}`);
      await load(true);
    } catch (err) {
      Alert.alert("Failed", err.response?.data?.error || "Action failed. Check your connection.");
    } finally {
      setActionLoading(null);
    }
  }

  const myTasks    = tasks.filter((t) => t.driver_id === user?.id || t.driver_name === user?.name);
  const available  = tasks.filter((t) => !t.driver_id && t.status === "pending");
  const active     = myTasks.filter((t) => t.status !== "completed");
  const displayTasks = tab === "mine" ? active : available;

  const firstName = (user?.name || "Driver").split(" ")[0];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f1f5f9" }}>
      {/* ── Header ── */}
      <View style={{ backgroundColor: "#1a3a6b", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 }}>
        {/* Greeting row */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <View>
            <Text style={{ color: "#93c5fd", fontSize: 11, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 2 }}>
              Driver Portal
            </Text>
            <Text style={{ color: "#fff", fontSize: 22, fontWeight: "800" }}>
              Hello, {firstName}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => load(true)}
            activeOpacity={0.75}
            style={{
              width: 40, height: 40,
              backgroundColor: "rgba(255,255,255,0.12)",
              borderRadius: 20,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="refresh-outline" size={18} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Stats bar */}
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 16 }}>
          {[
            { v: active.length,    label: "Active",    valueColor: "#fbbf24", bg: "rgba(251,191,36,0.12)"  },
            { v: available.length, label: "Available", valueColor: "#34d399", bg: "rgba(52,211,153,0.12)"  },
            { v: myTasks.filter((t) => t.status === "completed").length, label: "Done", valueColor: "#60a5fa", bg: "rgba(96,165,250,0.12)" },
          ].map((s) => (
            <View key={s.label} style={{
              flex: 1,
              backgroundColor: s.bg,
              borderRadius: 14,
              paddingVertical: 10,
              paddingHorizontal: 8,
              alignItems: "center",
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.08)",
            }}>
              <Text style={{ fontSize: 26, fontWeight: "900", color: s.valueColor, lineHeight: 30 }}>
                {s.v}
              </Text>
              <Text style={{ fontSize: 9, fontWeight: "700", color: "rgba(255,255,255,0.55)", letterSpacing: 0.8, textTransform: "uppercase", marginTop: 2 }}>
                {s.label}
              </Text>
            </View>
          ))}
        </View>

        {/* Tab switcher */}
        <View style={{
          flexDirection: "row",
          backgroundColor: "rgba(255,255,255,0.08)",
          borderRadius: 14,
          padding: 4,
          gap: 4,
        }}>
          {[["mine", "My Tasks"], ["available", "Available"]].map(([key, lbl]) => (
            <TouchableOpacity
              key={key}
              onPress={() => setTab(key)}
              activeOpacity={0.75}
              style={{
                flex: 1,
                paddingVertical: 11,
                borderRadius: 10,
                alignItems: "center",
                backgroundColor: tab === key ? "#fff" : "transparent",
                shadowColor: tab === key ? "#000" : "transparent",
                shadowOpacity: tab === key ? 0.08 : 0,
                shadowRadius: 4,
                elevation: tab === key ? 2 : 0,
              }}
            >
              <Text style={{
                fontSize: 12,
                fontWeight: "800",
                color: tab === key ? "#1a3a6b" : "rgba(255,255,255,0.55)",
              }}>
                {lbl}{key === "available" && available.length > 0 ? ` (${available.length})` : ""}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ── Floating location card ── */}
      <View style={{
        marginHorizontal: 16,
        marginTop: 12,
        marginBottom: 4,
        backgroundColor: "#fff",
        borderRadius: 16,
        padding: 14,
        shadowColor: "#000",
        shadowOpacity: 0.06,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 3,
        borderWidth: 1,
        borderColor: "#f1f5f9",
      }}>
        <Text style={{ fontSize: 10, fontWeight: "800", color: "#94a3b8", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>
          My Location
        </Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#f8fafc",
            borderWidth: 1,
            borderColor: "#e2e8f0",
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 2,
            gap: 6,
          }}>
            <Ionicons name="location-outline" size={15} color="#94a3b8" />
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="e.g. Kaloor Junction, Kochi"
              placeholderTextColor="#b0bec5"
              returnKeyType="done"
              onSubmitEditing={saveLocation}
              style={{ flex: 1, fontSize: 13, color: "#1e293b", fontWeight: "500", paddingVertical: 10 }}
            />
          </View>
          <TouchableOpacity
            onPress={saveLocation}
            disabled={savingLoc || !location.trim() || location === savedLoc}
            activeOpacity={0.8}
            style={{
              backgroundColor: "#1a3a6b",
              paddingHorizontal: 16,
              borderRadius: 12,
              alignItems: "center",
              justifyContent: "center",
              opacity: (savingLoc || !location.trim() || location === savedLoc) ? 0.4 : 1,
            }}
          >
            {savingLoc
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={{ color: "#fff", fontSize: 12, fontWeight: "800" }}>Save</Text>
            }
          </TouchableOpacity>
        </View>
        {savedLoc ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 }}>
            <Ionicons name="checkmark-circle" size={13} color="#10b981" />
            <Text style={{ fontSize: 11, color: "#10b981", fontWeight: "600" }}>{savedLoc}</Text>
          </View>
        ) : null}
      </View>

      {/* ── Task list ── */}
      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#1a3a6b" />
          <Text style={{ marginTop: 12, color: "#94a3b8", fontSize: 13, fontWeight: "600" }}>Loading tasks…</Text>
        </View>
      ) : (
        <FlatList
          data={displayTasks}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, paddingTop: 12 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#1a3a6b" />
          }
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 60, paddingHorizontal: 32 }}>
              <View style={{
                width: 80, height: 80, borderRadius: 40,
                backgroundColor: "#f1f5f9",
                alignItems: "center", justifyContent: "center",
                marginBottom: 16,
              }}>
                <Ionicons
                  name={tab === "mine" ? "checkmark-done-circle-outline" : "car-outline"}
                  size={40}
                  color="#cbd5e1"
                />
              </View>
              <Text style={{ fontSize: 16, fontWeight: "700", color: "#475569", textAlign: "center" }}>
                {tab === "mine" ? "No active tasks" : "No tasks available"}
              </Text>
              <Text style={{ fontSize: 13, color: "#94a3b8", marginTop: 6, textAlign: "center", lineHeight: 19 }}>
                {tab === "mine"
                  ? "Switch to Available to pick up a new delivery task."
                  : "No unassigned tasks right now. Pull to refresh."}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TaskCard
              task={item}
              userId={user?.id}
              actionLoading={actionLoading}
              onAction={handleAction}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}
