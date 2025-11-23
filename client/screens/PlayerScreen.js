import React, { useEffect, useState, useRef } from "react";
import { View, Text, Image, StyleSheet, Pressable, Alert, Platform } from "react-native";
import { useRoute, useNavigation, useFocusEffect } from "@react-navigation/native";
import { Entypo, AntDesign, Ionicons, Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Audio } from "expo-av";

const API_BASE =
  Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://localhost:4000";

export default function PlayerScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { songId, title: navTitle, artist: navArtist, cover } = route.params || {};

  const [isFavorite, setIsFavorite] = useState(false);
  const [checking, setChecking] = useState(false);

  // audio states
  const [song, setSong] = useState(null);
  const [isLoadingSong, setIsLoadingSong] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const soundRef = useRef(null);

  // load song data from backend
  useEffect(() => {
    async function fetchSong() {
      if (!songId) return;
      setIsLoadingSong(true);
      try {
        const res = await axios.get(`${API_BASE}/api/music/song/${songId}`);
        setSong(res.data);
      } catch (e) {
        console.warn("fetch song error", e?.message || e);
      } finally {
        setIsLoadingSong(false);
      }
    }
    fetchSong();
  }, [songId]);

  // favorite check
  useEffect(() => {
    const check = async () => {
      try {
        setChecking(true);
        const token = await AsyncStorage.getItem("token");
        const userId = await AsyncStorage.getItem("userId");
        const res = await axios.get(`${API_BASE}/api/favorites/check`, {
          params: { songId, userId },
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        setIsFavorite(!!res.data.favorite);
      } catch (err) {
        console.warn("fav check", err?.message || err);
      } finally {
        setChecking(false);
      }
    };
    if (songId) check();
  }, [songId]);

  // HÀM DỪNG + GIẢI PHÓNG
  const cleanupPlayback = async () => {
    if (soundRef.current) {
      try { await soundRef.current.stopAsync(); } catch {}
      try { await soundRef.current.unloadAsync(); } catch {}
      soundRef.current = null;
      setIsPlaying(false);
      setPosition(0);
    }
  };

  // Dừng khi rời màn (blur)
  useFocusEffect(
    React.useCallback(() => {
      // onFocus: không làm gì
      return () => {
        // onBlur: dừng và unload
        cleanupPlayback();
      };
    }, [])
  );

  // Cleanup khi unmount (phòng hờ)
  useEffect(() => {
    return () => {
      cleanupPlayback();
    };
  }, []);

  const getAudioUrl = () =>
    song?.audioUrl ||
    song?.url ||
    song?.previewUrl ||
    "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"; // fallback

  async function loadAndPlay() {
    try {
      const audioUrl = getAudioUrl();
      if (!audioUrl) {
        Alert.alert("Không có audio URL");
        return;
      }
      // stop existing
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });
      const { sound, status } = await Audio.Sound.createAsync(
        { uri: audioUrl },
        { shouldPlay: true },
        onStatusUpdate
      );
      soundRef.current = sound;
      setIsPlaying(true);
      setDuration(status.durationMillis || 0);
      setPosition(status.positionMillis || 0);
    } catch (e) {
      console.warn("play error", e?.message || e);
    }
  }

  function onStatusUpdate(st) {
    if (!st.isLoaded) return;
    setPosition(st.positionMillis);
    setDuration(st.durationMillis || 0);
    if (st.didJustFinish) {
      setIsPlaying(false);
    }
  }

  async function togglePlayPause() {
    if (!soundRef.current) {
      await loadAndPlay();
      return;
    }
    if (isPlaying) {
      await soundRef.current.pauseAsync();
      setIsPlaying(false);
    } else {
      await soundRef.current.playAsync();
      setIsPlaying(true);
    }
  }

  async function seekBy(ms) {
    if (!soundRef.current || !duration) return;
    const next = Math.max(0, Math.min(position + ms, duration));
    await soundRef.current.setPositionAsync(next);
    setPosition(next);
  }

  async function stopPlayback() {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      setIsPlaying(false);
      setPosition(0);
    }
  }

  const toggleFavorite = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const userId = await AsyncStorage.getItem("userId");
      if (!userId && !token) {
        Alert.alert("Lỗi", "Bạn cần đăng nhập để yêu thích bài hát");
        return;
      }
      if (!isFavorite) {
        await axios.post(
          `${API_BASE}/api/favorites`,
          { songId, userId },
          { headers: token ? { Authorization: `Bearer ${token}` } : undefined }
        );
        setIsFavorite(true);
      } else {
        await axios.delete(`${API_BASE}/api/favorites/${songId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          params: { userId },
        });
        setIsFavorite(false);
      }
    } catch (err) {
      console.error("toggle fav error", err?.response?.data || err.message || err);
      Alert.alert("Lỗi", "Không thể cập nhật danh sách yêu thích");
    }
  };

  const displayTitle = song?.title || navTitle || "Unknown";
  const displayArtist = song?.artist || navArtist || "Unknown artist";
  const displayCover =
    cover ||
    song?.coverUrl ||
    song?.imageUrl ||
    `https://i.pravatar.cc/300?u=${songId || displayTitle}`;

  const progress = duration ? position / duration : 0;
  const formatTime = (ms) => {
    if (!ms) return "0:00";
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec < 10 ? "0" + sec : sec}`;
    };

  return (
    <View style={styles.container}>
      <Pressable
        onPress={async () => {
          await cleanupPlayback();
          navigation.goBack();
        }}
        style={styles.back}
      >
        <Entypo name="chevron-small-down" size={28} color="white" />
      </Pressable>

      {displayCover ? (
        <Image source={{ uri: displayCover }} style={styles.cover} />
      ) : (
        <View style={styles.coverPlaceholder} />
      )}

      <Text style={styles.title} numberOfLines={2}>
        {displayTitle}
      </Text>
      <Text style={styles.artist}>{displayArtist}</Text>

      {/* Progress bar */}
      <View style={{ width: "80%", marginTop: 20 }}>
        <View style={{ height: 4, backgroundColor: "#333", borderRadius: 2 }}>
          <View
            style={{
              height: 4,
              width: `${progress * 100}%`,
              backgroundColor: "#1DB954",
              borderRadius: 2,
            }}
          />
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
          <Text style={{ color: "#999", fontSize: 12 }}>{formatTime(position)}</Text>
          <Text style={{ color: "#999", fontSize: 12 }}>{formatTime(duration)}</Text>
        </View>
      </View>

      <View style={styles.controls}>
        <Pressable onPress={() => seekBy(-10000)} style={styles.smallBtn}>
          <Ionicons name="play-back" size={24} color="white" />
        </Pressable>

        <Pressable onPress={togglePlayPause} style={styles.playButton}>
          {isPlaying ? (
            <Feather name="pause" size={30} color="black" />
          ) : (
            <Entypo name="controller-play" size={34} color="black" />
          )}
        </Pressable>

        <Pressable onPress={() => seekBy(10000)} style={styles.smallBtn}>
          <Ionicons name="play-forward" size={24} color="white" />
        </Pressable>
      </View>

      <View style={{ flexDirection: "row", marginTop: 16, gap: 20 }}>
        <Pressable onPress={toggleFavorite}>
          {isFavorite ? (
            <AntDesign name="heart" size={28} color="#1DB954" />
          ) : (
            <AntDesign name="hearto" size={28} color="white" />
          )}
        </Pressable>
        <Pressable onPress={stopPlayback}>
          <Feather name="square" size={28} color="white" />
        </Pressable>
        <Pressable onPress={loadAndPlay}>
          <Feather name="refresh-ccw" size={28} color="white" />
        </Pressable>
      </View>

      <Text style={styles.idText}>id: {songId ?? "—"}</Text>
      {isLoadingSong && <Text style={{ color: "#666", marginTop: 10 }}>Đang tải bài hát...</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#040306", alignItems: "center", paddingTop: 40 },
  back: { position: "absolute", top: 8, left: 12, padding: 8 },
  cover: { width: 300, height: 300, borderRadius: 8, marginTop: 40 },
  coverPlaceholder: { width: 300, height: 300, borderRadius: 8, marginTop: 40, backgroundColor: "#222" },
  title: { color: "white", fontSize: 20, fontWeight: "700", marginTop: 18, textAlign: "center", paddingHorizontal: 20 },
  artist: { color: "#b3b3b3", marginTop: 6 },
  controls: { flexDirection: "row", marginTop: 24, alignItems: "center", gap: 16 },
  playButton: { width: 64, height: 64, borderRadius: 32, backgroundColor: "#1DB954", alignItems: "center", justifyContent: "center" },
  smallBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#222", alignItems: "center", justifyContent: "center" },
  idText: { color: "#666", fontSize: 12, marginTop: 20 },
});