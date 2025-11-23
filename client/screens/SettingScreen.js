import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  Image,
  Pressable,
  Alert,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { AntDesign } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

const API_BASE =
  Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://localhost:4000";

export default function SettingScreen() {
  const navigation = useNavigation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // fetch profile from backend (/api/auth/me)
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        if (!token) {
          setUser(null);
          setLoading(false);
          return;
        }
        const res = await axios.get(`${API_BASE}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (mounted) setUser(res.data);
      } catch (err) {
        console.warn("Get profile error:", err?.response?.data || err.message || err);
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = () => {
    navigation.navigate('Login')
    
  };

  const handleAccount = () => {
    // navigate to profile/details screen if available
    navigation.navigate("Profile");
  };

  const avatarUri =
    (user && (user.avatarUrl || user.avatar || user.photo)) ||
    "https://i.pravatar.cc/150";

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => navigation.goBack()}>
          <AntDesign name="left" size={20} color="white" />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.profileRow}>
        <Image source={{ uri: avatarUri }} style={styles.avatar} />
        <View style={{ marginLeft: 12 }}>
          <Text style={styles.nameText}>
            {loading ? "Loading..." : user?.username || user?.name || user?.email || "User"}
          </Text>
          <Text style={styles.subText}>View and edit account</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Pressable
          onPress={handleAccount}
          style={styles.row}
          hitSlop={8}
          android_ripple={{ color: "#333" }}
          accessibilityRole="button"
        >
          <Text style={styles.rowText}>Account</Text>
          <AntDesign name="right" size={14} color="white" />
        </Pressable>

        <Pressable
          onPress={handleLogout}
          style={[styles.row, { marginTop: 12 }]}
          hitSlop={12}
          android_ripple={{ color: "#441111" }}
          accessibilityRole="button"
        >
          <Text style={[styles.rowText, { color: "#FF6666" }]}>Logout</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212", paddingHorizontal: 20, paddingTop: 18 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle: { color: "white", fontSize: 16, fontWeight: "700" },
  profileRow: { flexDirection: "row", alignItems: "center", marginTop: 24 },
  avatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: "#222" },
  nameText: { color: "white", fontSize: 18, fontWeight: "700" },
  subText: { color: "#B3B3B3", marginTop: 4 },
  section: { marginTop: 30 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 10,
    backgroundColor: "#1f1f1f",
    borderRadius: 8,
  },
  rowText: { color: "white", fontSize: 16, fontWeight: "600" },
});
