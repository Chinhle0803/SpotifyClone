import { StyleSheet, Text, View, Pressable, TextInput, Alert } from "react-native";
import React, { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { AntDesign, MaterialIcons, Entypo } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

export default function LoginScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const API_BASE = 'http://localhost:4000'; // <-- chỉnh host nếu cần (10.0.2.2 cho Android emulator)

  const handleLogin = async () => {
    try {
      const res = await axios.post(`${API_BASE}/api/auth/login`, { email, password });
      const { token, user } = res.data;
      await AsyncStorage.setItem('token', token);
      if (user?.id) await AsyncStorage.setItem('userId', user.id);
      setEmail("");       // CLEAR AFTER SUCCESS
      setPassword("");    // CLEAR AFTER SUCCESS
      navigation.navigate('Main');
    } catch (err) {
      console.error('Login error', err?.response?.data || err.message);
      Alert.alert('Login failed', err?.response?.data?.message || 'Kiểm tra email/password');
    }
  };

  return (
    <LinearGradient colors={["#040306", "#131624"]} style={{ flex: 1 }}>
      <SafeAreaView style={{ padding: 20 }}>
        <Entypo name="spotify" size={80} color="white" style={{textAlign:'center'}} />
        <Text style={{ color: "white", fontSize: 28, fontWeight: "bold", textAlign: 'center', marginTop: 20 }}>
          Sign in
        </Text>

        <View style={{ height: 20 }} />

        <TextInput
          placeholder="Email"
          placeholderTextColor="#ccc"
          value={email}
          onChangeText={setEmail}
          style={{ backgroundColor: '#222', color: 'white', padding: 12, borderRadius: 8, marginBottom: 12 }}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          placeholder="Password"
          placeholderTextColor="#ccc"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={{ backgroundColor: '#222', color: 'white', padding: 12, borderRadius: 8, marginBottom: 12 }}
        />

        <Pressable onPress={handleLogin} style={{ backgroundColor: '#1DB954', padding: 12, borderRadius: 8, alignItems: 'center' }}>
          <Text>Sign in</Text>
        </Pressable>

        <Pressable onPress={() => navigation.navigate('Signup')} style={{ marginTop: 12, alignItems: 'center' }}>
          <Text style={{ color: 'white' }}>Register</Text>
        </Pressable>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  text: {
    fontWeight: "500",
    color: "white",
    textAlign: "center",
    flex: 1,
  },
  button: {
    backgroundColor: "#131624",
    padding: 10,
    marginLeft: "auto",
    marginRight: "auto",
    width: 300,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 10,
    borderColor: "#C0C0C0",
    borderWidth: 0.8,
  },
});
