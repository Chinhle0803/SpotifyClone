import { StyleSheet, Text, View, Image, Pressable } from "react-native";
import React, { useEffect, useState } from "react";
import {
  Ionicons,
  MaterialCommunityIcons,
  AntDesign,
  Feather,
} from "@expo/vector-icons";
import Badge from "../components/Badge";
import { Modal, TextInput, Alert, Platform } from "react-native";
import axios from "axios";

const API_BASE =
  Platform.OS === "android"
    ? "http://10.0.2.2:4000"
    : "http://localhost:4000";

export default function LibraryScreen({ navigation }) {
  const [showAdd, setShowAdd] = useState(false);
  const [fTitle, setFTitle] = useState("");
  const [fArtist, setFArtist] = useState("");
  const [fAlbum, setFAlbum] = useState("");
  const [fGenre, setFGenre] = useState("");
  const [fAudioUrl, setFAudioUrl] = useState("");

  async function handleCreateSong() {
    if (!fTitle.trim() || !fArtist.trim()) {
      Alert.alert("Lỗi", "Nhập ít nhất tiêu đề và nghệ sĩ");
      return;
    }
    try {
      const res = await axios.post(`${API_BASE}/api/music/songs`, {
        title: fTitle,
        artist: fArtist,
        album: fAlbum,
        genre: fGenre,
        audioUrl: fAudioUrl,
      });
      Alert.alert("Thành công", "Đã thêm bài hát");
      // reset
      setFTitle("");
      setFArtist("");
      setFAlbum("");
      setFGenre("");
      setFAudioUrl("");
      setShowAdd(false);
    } catch (e) {
      Alert.alert("Lỗi", e?.response?.data?.message || e.message);
    }
  }
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={{ flexDirection: "row" }}>
          <Image
            resizeMode="cover"
            style={{ width: 35, height: 35, borderRadius: 27.5 }}
            source={require("../assets/avatar.png")}
          ></Image>
          <Text
            style={{
              color: "#fff",
              fontSize: 24,
              fontWeight: 600,
              marginLeft: 5,
            }}
          >
            Your Library
          </Text>
        </View>
        <Pressable onPress={() => setShowAdd(true)}>
          <Ionicons name="ios-add-outline" size={24} color="white" />
        </Pressable>
      </View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginHorizontal: 7,
          marginVertical: 8,
        }}
      >
        <Badge title={"Playlist"}></Badge>
        <Badge title={"Artists"}></Badge>
        <Badge title={"Albums"}></Badge>
        <Badge title={"Podcasts & shows"}></Badge>
      </View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginHorizontal: 10,
        }}
      >
        <View style={{ flexDirection: "row" }}>
          <Ionicons name="arrow-down" size={15} color="white" />
          <Ionicons name="arrow-up" size={15} color="white" />
          <Text
            style={{
              fontSize: 12,
              color: "#fff",
              fontWeight: 600,
              paddingLeft: 5,
            }}
          >
            Recently played
          </Text>
        </View>
        <MaterialCommunityIcons name="vector-square" size={24} color="white" />
      </View>

      <View style={styles.content}>
        <View
          style={{ flexDirection: "row", marginLeft: 8, marginVertical: 5 }}
        >
          <View
            style={{
              background:
                "linear-gradient(134deg, #4A39EA 13.16%, #868AE1 56.47%, #B9D4DB 98.68%)",
              width: 67,
              height: 67,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Pressable onPress={() => navigation.navigate("Liked")}>
              <AntDesign name="heart" size={24} color="white" />
            </Pressable>
          </View>
          <View style={{ marginLeft: 6, paddingVertical: 10 }}>
            <Text style={{ fontSize: 15, color: "white", fontWeight: "600" }}>
              Liked Songs
            </Text>
            <View style={{ justifyContent: "flex-end", flexDirection: "row" }}>
              <Text style={styles.sub}>Playlist</Text>
              <Text style={[styles.sub, { paddingLeft: 5 }]}>58 songs</Text>
            </View>
          </View>
        </View>
        <View
          style={{ flexDirection: "row", marginLeft: 8, marginVertical: 5 }}
        >
          <Pressable
            onPress={() => navigation.navigate("Episode")}
            style={{
              background: "#006350",
              width: 67,
              height: 67,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Feather name="save" size={24} color="white" />
          </Pressable>
          <View style={{ marginLeft: 6, paddingVertical: 10 }}>
            <Text style={{ fontSize: 15, color: "white", fontWeight: "600" }}>
              Your Episodes
            </Text>
            <View style={{ justifyContent: "flex-end", flexDirection: "row" }}>
              <Text style={styles.sub}>Save & downloaded episodes</Text>
            </View>
          </View>
        </View>
      </View>

      <Modal
        transparent
        visible={showAdd}
        animationType="slide"
        onRequestClose={() => setShowAdd(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.7)",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <View
            style={{
              backgroundColor: "#1e1e1e",
              borderRadius: 12,
              padding: 16,
            }}
          >
            <Text
              style={{
                color: "white",
                fontSize: 18,
                fontWeight: "700",
                marginBottom: 12,
              }}
            >
              Thêm bài hát
            </Text>
            <TextInput
              placeholder="Tiêu đề *"
              placeholderTextColor="#888"
              style={inputStyle}
              value={fTitle}
              onChangeText={setFTitle}
            />
            <TextInput
              placeholder="Nghệ sĩ *"
              placeholderTextColor="#888"
              style={inputStyle}
              value={fArtist}
              onChangeText={setFArtist}
            />
            <TextInput
              placeholder="Album"
              placeholderTextColor="#888"
              style={inputStyle}
              value={fAlbum}
              onChangeText={setFAlbum}
            />
            <TextInput
              placeholder="Thể loại"
              placeholderTextColor="#888"
              style={inputStyle}
              value={fGenre}
              onChangeText={setFGenre}
            />
            <TextInput
              placeholder="Audio URL (mp3)"
              placeholderTextColor="#888"
              style={inputStyle}
              value={fAudioUrl}
              onChangeText={setFAudioUrl}
            />
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginTop: 16,
              }}
            >
              <Pressable
                onPress={() => setShowAdd(false)}
                style={btnSecondary}
              >
                <Text style={{ color: "white" }}>Hủy</Text>
              </Pressable>
              <Pressable
                onPress={handleCreateSong}
                style={btnPrimary}
              >
                <Text style={{ color: "black", fontWeight: "600" }}>Lưu</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 5,
    marginVertical: 10,
  },
  content: {},
  sub: {
    fontSize: 13,
    color: "#B3B3B3",
    fontWeight: "500",
  },
});

const inputStyle = {
  backgroundColor: "#2a2a2a",
  color: "white",
  padding: 12,
  borderRadius: 8,
  marginBottom: 10,
};

const btnPrimary = {
  backgroundColor: "#1DB954",
  paddingVertical: 10,
  paddingHorizontal: 24,
  borderRadius: 24,
  alignItems: "center",
  justifyContent: "center",
};

const btnSecondary = {
  backgroundColor: "#444",
  paddingVertical: 10,
  paddingHorizontal: 24,
  borderRadius: 24,
  alignItems: "center",
  justifyContent: "center",
};
