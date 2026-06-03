import { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import client from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [[, token], [, userStr]] = await AsyncStorage.multiGet(["token", "user"]);
        if (token && userStr) setUser(JSON.parse(userStr));
      } catch {}
      setLoading(false);
    })();
  }, []);

  async function login(email, password) {
    const res = await client.post("/api/auth/login", { email, password });
    const { token, user: u } = res.data;
    await AsyncStorage.multiSet([["token", token], ["user", JSON.stringify(u)]]);
    setUser(u);
    return u;
  }

  async function logout() {
    await AsyncStorage.multiRemove(["token", "user"]);
    setUser(null);
  }

  async function refreshUser() {
    try {
      const res = await client.get("/api/auth/me");
      const u = res.data;
      await AsyncStorage.setItem("user", JSON.stringify(u));
      setUser(u);
    } catch {}
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
