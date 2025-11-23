import React, { useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  Pressable,
  View,
  TextInput,
  ActivityIndicator,
  Platform,
} from "react-native";
import { Entypo, AntDesign } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { useNavigation } from "@react-navigation/native";

const API_BASE =
  Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://127.0.0.1:4000";

export default function SignupScreen() {
  const navigation = useNavigation();
  const [stage, setStage] = useState("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeNews, setAgreeNews] = useState(false);
  const [agreeShare, setAgreeShare] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Validation", "Please enter email and password");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Validation", "Password and confirm password do not match");
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post(`${API_BASE}/api/auth/register`, {
        name,
        email,
        password,
      });
      const { token, user } = res.data || {};
      if (token) await AsyncStorage.setItem("token", token);
      if (user?.id) await AsyncStorage.setItem("userId", user.id);
      // CLEAR FIELDS AFTER SUCCESS
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setName("");
      navigation.replace("Main");
    } catch (err) {
      console.error("Register error:", err?.response?.data || err.message || err);
      Alert.alert(
        "Register failed",
        err?.response?.data?.message || "Có lỗi khi tạo tài khoản"
      );
    } finally {
      setLoading(false);
    }
  };

  const renderCurrentStage = () => {
    switch (stage) {
      case "email":
        return (
          <View>
            <Text style={styles.label}>Email</Text>
            <TextInput
              placeholder="you@example.com"
              placeholderTextColor="#aaa"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />
            <View style={{ alignItems: "center", justifyContent: "center", paddingTop: 20 }}>
              <Pressable onPress={() => setStage("password")} style={styles.button}>
                <Text style={styles.buttonText}>Next</Text>
              </Pressable>
            </View>
          </View>
        );
      case "password":
        return (
          <View>
            <Text style={styles.label}>Password</Text>
            <TextInput
              placeholder="Password"
              placeholderTextColor="#aaa"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              style={styles.input}
            />
            <Text style={styles.label}>Confirm password</Text>
            <TextInput
              placeholder="Confirm password"
              placeholderTextColor="#aaa"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              style={styles.input}
            />
            <View style={{ alignItems: "center", justifyContent: "center", paddingTop: 20 }}>
              <Pressable onPress={() => setStage("name")} style={styles.button}>
                <Text style={styles.buttonText}>Next</Text>
              </Pressable>
            </View>
          </View>
        );
      case "name":
        return (
          <View>
            <Text style={styles.label}>Full name</Text>
            <TextInput
              placeholder="Your name"
              placeholderTextColor="#aaa"
              value={name}
              onChangeText={setName}
              style={styles.input}
            />

            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 12 }}>
              <Text style={styles.text}>Send me news and offers</Text>
              <Pressable onPress={() => setAgreeNews(!agreeNews)}>
                {agreeNews ? (
                  <AntDesign name="checksquare" size={24} color="white" />
                ) : (
                  <Entypo name="circle" size={24} color="white" />
                )}
              </Pressable>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 12 }}>
              <Text style={styles.text}>Share data with content providers</Text>
              <Pressable onPress={() => setAgreeShare(!agreeShare)}>
                {agreeShare ? (
                  <AntDesign name="checksquare" size={24} color="white" />
                ) : (
                  <Entypo name="circle" size={24} color="white" />
                )}
              </Pressable>
            </View>

            <View style={{ alignItems: "center", marginTop: 30 }}>
              <Pressable onPress={handleCreate} style={[styles.button, { width: 180 }]}>
                {loading ? (
                  <ActivityIndicator color="black" />
                ) : (
                  <Text style={styles.buttonText}>Create an account</Text>
                )}
              </Pressable>
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <View style={styles.centeredView}>
      {/* Header */}
      <View style={{ flexDirection: "row", marginTop: 10, alignItems: "center" }}>
        <Pressable onPress={() => navigation.navigate("Login")}>
          <AntDesign name="arrowleft" size={24} color="white" />
        </Pressable>
        <Text style={styles.header}>Create account</Text>
      </View>
      <View style={{ padding: 16 }}>{renderCurrentStage()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  centeredView: {
    flex: 1,
    backgroundColor: "#000",
  },
  header: {
    textAlign: "center",
    color: "white",
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
  },
  label: {
    color: "#fff",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#222",
    color: "white",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 21,
    width: 120,
    height: 42,
    backgroundColor: "#F5F5F5",
  },
  buttonText: {
    color: "#000",
    fontSize: 15,
    fontWeight: "600",
  },
  text: {
    marginVertical: 8,
    color: "#fff",
    fontSize: 14,
    flex: 1,
  },
});
