import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { useNavigation } from "@react-navigation/native";

const API_BASE =
  Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://127.0.0.1:4000";

export default function ProfileScreen() {
  const nav = useNavigation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState({ name: "", email: "", avatarUrl: "" });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        if (!token) {
          nav.replace("Login");
          return;
        }
        const res = await axios.get(`${API_BASE}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (mounted && res.data) {
          setUser({
            name: res.data.name || res.data.username || "",
            email: res.data.email || "",
            avatarUrl: res.data.avatarUrl || res.data.avatar || "",
          });
        }
      } catch (err) {
        console.warn("profile load", err?.response?.data || err.message || err);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => (mounted = false);
  }, [nav]);

  const handleSave = async () => {
    if (!user.name?.trim()) {
      Alert.alert("Validation", "Name is required");
      return;
    }
    try {
      setSaving(true);
      const token = await AsyncStorage.getItem("token");
      const res = await axios.put(
        `${API_BASE}/api/auth/me`,
        { name: user.name, avatarUrl: user.avatarUrl },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      Alert.alert("Saved", "Profile updated");
      nav.goBack();
    } catch (err) {
      console.error("save profile error:", err?.response?.data || err.message || err);
      Alert.alert("Error", err?.response?.data?.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
        <Pressable onPress={() => nav.goBack()}>
          <Text style={{ color: "white" }}>Back</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>Name</Text>
      <TextInput
        value={user.name}
        onChangeText={(t) => setUser((s) => ({ ...s, name: t }))}
        placeholder="Full name"
        placeholderTextColor="#888"
        style={styles.input}
      />

      <Text style={styles.label}>Email (read only)</Text>
      <TextInput value={user.email} editable={false} style={[styles.input, { opacity: 0.7 }]} />

      <Text style={styles.label}>Avatar URL</Text>
      <TextInput
        value={user.avatarUrl}
        onChangeText={(t) => setUser((s) => ({ ...s, avatarUrl: t }))}
        placeholder="https://..."
        placeholderTextColor="#888"
        style={styles.input}
      />

      <Pressable
        style={({ pressed }) => [
          styles.button,
          (saving || loading) && { opacity: 0.6 },
          pressed && { transform: [{ scale: 0.995 }] },
        ]}
        onPress={handleSave}
        hitSlop={8}
        accessibilityRole="button"
        accessible
        disabled={saving || loading}
      >
        <Text style={styles.buttonText}>{saving ? "Saving..." : "Save"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#121212" },
  label: { color: "white", marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: "#222",
    color: "white",
    padding: 12,
    borderRadius: 8,
  },
  button: {
    marginTop: 24,
    backgroundColor: "#1DB954",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonText: { color: "black", fontWeight: "700" },
});