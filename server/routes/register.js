import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Platform } from "react-native";

const API_BASE =
  Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://localhost:4000";

// ...existing code...
async function handleRegister() {
  try {
    const res = await axios.post(`${API_BASE}/api/auth/register`, {
      name: nameValue, // your local state field
      email: emailValue,
      password: passwordValue,
    });
    const { token, user } = res.data;
    if (token) {
      await AsyncStorage.setItem("token", token);
    }
    if (user?.id) {
      await AsyncStorage.setItem("userId", user.id);
    }
    // navigate to main/home after successful register
    navigation.replace("Main");
  } catch (err) {
    console.error("Register error:", err?.response?.data || err.message || err);
    Alert.alert("Đăng ký thất bại", err?.response?.data?.message || "Có lỗi xảy ra");
  }
}