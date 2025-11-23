import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,Platform
} from "react-native";
import React, { useState, useEffect, useContext, useRef } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { AntDesign } from "@expo/vector-icons";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { Entypo } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Player } from "../PlayerContext";
import { BottomModal } from "react-native-modals";
import { ModalContent } from "react-native-modals";
import { Audio } from "expo-av";
import { debounce } from "lodash";

const API_BASE =
  Platform?.OS === "android" ? "http://10.0.2.2:4000" : "http://localhost:4000";

const LikedSongsScreen = () => {
  const colors = [
    "#27374D",
    "#1D267D",
    "#BE5A83",
    "#212A3E",
    "#917FB3",
    "#37306B",
    "#443C68",
    "#5B8FB9",
    "#144272",
  ];
  const navigation = useNavigation();
  const [backgroundColor, setBackgroundColor] = useState("#0A2647");
  const { currentTrack, setCurrentTrack } = useContext(Player);
  const [modalVisible, setModalVisible] = useState(false);

  // savedTracks now holds songs returned from backend favorites (or Spotify saved format)
  const [savedTracks, setSavedTracks] = useState([]);
  const [searchedTracks, setSearchedTracks] = useState([]);
  const [input, setInput] = useState("");
  const value = useRef(0);
  const [currentSound, setCurrentSound] = useState(null);
  const [progress, setProgress] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingFav, setLoadingFav] = useState(true);

  // Fetch favorites from backend
  async function getSavedTracks() {
    try {
      setLoadingFav(true);
      const token = await AsyncStorage.getItem("token");
      const userId = await AsyncStorage.getItem("userId");
      const res = await axios.get(`${API_BASE}/api/favorites`, {
        params: { userId },
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      // backend returns array of songs
      setSavedTracks(Array.isArray(res.data) ? res.data : []);
      // initialize search results
      setSearchedTracks(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("get favorites error:", err?.response?.data || err.message || err);
      setSavedTracks([]);
      setSearchedTracks([]);
    } finally {
      setLoadingFav(false);
    }
  }

  useEffect(() => {
    getSavedTracks();
  }, []);

  // find audio URL safely for DB or Spotify items
  const extractPreviewUrl = (item) =>
    item?.track?.preview_url ||
    item?.previewUrl ||
    item?.audioUrl ||
    item?.audio ||
    item?.url ||
    null;

  // play helper supports both Spotify saved track objects and DB song objects
  const play = async (nextTrack) => {
    const preview_url = extractPreviewUrl(nextTrack);
    if (!preview_url) {
      console.log("No preview/audio URL available for this track");
      // still set currentTrack to show UI
      setCurrentTrack(nextTrack);
      return;
    }

    try {
      if (currentSound) {
        await currentSound.stopAsync();
      }
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: false,
      });
      const { sound, status } = await Audio.Sound.createAsync(
        { uri: preview_url },
        { shouldPlay: true, isLooping: false },
        onPlaybackStatusUpdate
      );
      onPlaybackStatusUpdate(status);
      setCurrentSound(sound);
      setIsPlaying(status.isLoaded);
      setCurrentTrack(nextTrack);
      await sound.playAsync();
    } catch (err) {
      console.log("play error:", err.message || err);
    }
  };

  const playTrack = async () => {
    if (savedTracks.length > 0) {
      setCurrentTrack(savedTracks[0]);
      await play(savedTracks[0]);
    }
  };

  const onPlaybackStatusUpdate = async (status) => {
    if (!status) return;
    if (status.isLoaded && status.isPlaying) {
      const prog = status.positionMillis / status.durationMillis;
      setProgress(prog);
      setCurrentTime(status.positionMillis);
      setTotalDuration(status.durationMillis);
    }
    if (status.didJustFinish === true) {
      setCurrentSound(null);
      playNextTrack();
    }
  };

  const extractTitle = (item) =>
    item?.track?.name || item?.title || item?.name || "Untitled";
  const extractArtist = (item) =>
    item?.track?.artists?.map((a) => a.name).join(", ") ||
    item?.artist ||
    (Array.isArray(item?.artists) && item.artists.map((a) => a.name).join(", ")) ||
    "Unknown";

  // local search supporting both shapes
  function handleSearch(text) {
    if (!text || text.trim().length === 0) {
      setSearchedTracks(savedTracks);
      return;
    }
    const q = text.toLowerCase();
    const filtered = savedTracks.filter((item) => {
      const title = extractTitle(item).toLowerCase();
      const artist = extractArtist(item).toLowerCase();
      return title.includes(q) || artist.includes(q);
    });
    setSearchedTracks(filtered);
  }

  const debouncedSearch = debounce(handleSearch, 300);

  const handleInputChange = (text) => {
    setInput(text);
    debouncedSearch(text);
  };

  // next/prev handling based on index in searchedTracks
  const playNextTrack = async () => {
    if (currentSound) {
      await currentSound.stopAsync();
      setCurrentSound(null);
    }
    value.current += 1;
    if (value.current < searchedTracks.length) {
      const nextTrack = searchedTracks[value.current];
      setCurrentTrack(nextTrack);
      await play(nextTrack);
    } else {
      console.log("end of playlist");
    }
  };

  const playPreviousTrack = async () => {
    if (currentSound) {
      await currentSound.stopAsync();
      setCurrentSound(null);
    }
    value.current = Math.max(0, value.current - 1);
    if (value.current < searchedTracks.length) {
      const nextTrack = searchedTracks[value.current];
      setCurrentTrack(nextTrack);
      await play(nextTrack);
    }
  };

  // UI row renderer
  const renderRow = ({ item, index }) => {
    const title = extractTitle(item);
    const artist = extractArtist(item);
    const cover =
      item?.coverUrl ||
      item?.album?.images?.[0]?.url ||
      item?.track?.album?.images?.[0]?.url ||
      `https://i.pravatar.cc/150?u=${encodeURIComponent(title + artist)}`;
    const id = item?._id || item?.id || String(index);
    return (
      <Pressable
        key={id}
        onPress={() => {
          value.current = index;
          navigation.navigate("Player", {
            songId: id,
            title,
            artist,
            cover,
          });
        }}
        style={{
          flexDirection: "row",
          alignItems: "center",
          padding: 12,
          borderBottomWidth: 1,
          borderBottomColor: "#222",
        }}
      >
        <Image
          source={{ uri: cover }}
          style={{ width: 60, height: 60, borderRadius: 6, marginRight: 12 }}
        />
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#D8D9DA", fontSize: 16, fontWeight: "600" }} numberOfLines={1}>
            {title}
          </Text>
          <Text style={{ color: "#999", marginTop: 4 }} numberOfLines={1}>
            {artist}
          </Text>
        </View>
        <Pressable onPress={() => play(item)} style={{ padding: 8 }}>
          <Entypo name="controller-play" size={20} color="#D8D9DA" />
        </Pressable>
      </Pressable>
    );
  };

  return (
    <>
      <LinearGradient colors={["#614385", "#516395"]} style={{ flex: 1 }}>
        <ScrollView style={{ flex: 1, marginTop: 20 }}>
          <Pressable onPress={() => navigation.goBack()} style={{ marginHorizontal: 10 }}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </Pressable>

          <Pressable
            style={{
              marginHorizontal: 10,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 9,
            }}
          >
            <Pressable
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                backgroundColor: "#42275a",
                padding: 9,
                flex: 1,
                borderRadius: 3,
                height: 38,
              }}
            >
              <AntDesign name="search1" size={20} color="white" />
              <TextInput
                value={input}
                onChangeText={(text) => handleInputChange(text)}
                placeholder="Find in Liked songs"
                placeholderTextColor={"white"}
                style={{
                  fontWeight: "500",
                  color: "white",
                  flex: 1,
                  outlineStyle: "none",
                }}
              />
            </Pressable>

            <Pressable
              style={{
                marginHorizontal: 10,
                backgroundColor: "#42275a",
                padding: 10,
                borderRadius: 3,
                height: 38,
              }}
            >
              <Text style={{ color: "white" }}>Sort</Text>
            </Pressable>
          </Pressable>

          <View style={{ height: 50 }} />
          <View style={{ marginHorizontal: 10 }}>
            <Text style={{ fontSize: 18, fontWeight: "bold", color: "white" }}>
              Liked Songs
            </Text>
            <Text style={{ color: "white", fontSize: 13, marginTop: 5 }}>
              {savedTracks.length}
            </Text>
          </View>

          <Pressable
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginHorizontal: 10,
            }}
          >
            <Pressable
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: "#1DB954",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <AntDesign name="arrowdown" size={20} color="white" />
            </Pressable>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <MaterialCommunityIcons name="cross-bolnisi" size={24} color="#1DB954" />
              <Pressable onPress={playTrack} style={{ width: 60, height: 60, borderRadius: 30, justifyContent: "center", alignItems: "center", backgroundColor: "#1DB954" }}>
                <Entypo name="controller-play" size={30} color="black" />
              </Pressable>
            </View>
          </Pressable>

          <View style={{ marginTop: 12 }}>
            {loadingFav ? (
              <ActivityIndicator size="large" color="gray" />
            ) : searchedTracks.length === 0 ? (
              <View style={{ padding: 20 }}>
                <Text style={{ color: "#D8D9DA" }}>No liked songs found</Text>
              </View>
            ) : (
              <FlatList
                data={searchedTracks}
                renderItem={renderRow}
                keyExtractor={(item, idx) => item?._id || item?.id || String(idx)}
                showsVerticalScrollIndicator={false}
              />
            )}
          </View>
        </ScrollView>
      </LinearGradient>

      {/* displayed after receiving the event */}
      {currentTrack && (
        <Pressable
          onPress={() => setModalVisible(!modalVisible)}
          style={{
            backgroundColor: "#5072A7",
            width: "90%",
            padding: 10,
            marginLeft: "auto",
            marginRight: "auto",
            marginBottom: 15,
            position: "absolute",
            borderRadius: 6,
            left: 20,
            bottom: 10,
            justifyContent: "space-between",
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Image
              style={{ width: 40, height: 40 }}
              source={{
                uri:
                  currentTrack?.coverUrl ||
                  currentTrack?.track?.album?.images?.[0]?.url ||
                  `https://i.pravatar.cc/150?u=${encodeURIComponent(extractTitle(currentTrack))}`,
              }}
            />
            <Text numberOfLines={1} style={{ fontSize: 13, width: 220, color: "white", fontWeight: "bold" }}>
              {extractTitle(currentTrack)} • {extractArtist(currentTrack)}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <AntDesign name="heart" size={24} color="#1DB954" />
            <Pressable>
              <AntDesign name="pausecircle" size={24} color="white" />
            </Pressable>
          </View>
        </Pressable>
      )}

      <BottomModal visible={modalVisible} onHardwareBackPress={() => setModalVisible(false)} swipeDirection={["up", "down"]} swipeThreshold={200}>
        <ModalContent style={{ height: "100%", width: "100%", backgroundColor: "#5072A7" }}>
          <View style={{ height: "100%", width: "100%", marginTop: 40 }}>
            <Pressable style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <AntDesign onPress={() => setModalVisible(!modalVisible)} name="down" size={24} color="white" />
              <View>
                <Text style={{ fontSize: 14, fontWeight: "500", color: "white", padding: 3, textAlign: "center  " }}>PLAYING FROM YOUR LIBRARY</Text>
                <Text style={{ fontSize: 14, fontWeight: "bold", color: "white", textAlign: "center" }}>{extractTitle(currentTrack)}</Text>
              </View>
              <Entypo name="dots-three-vertical" size={24} color="white" />
            </Pressable>

            <View style={{ height: 70 }} />
            <View style={{ padding: 10 }}>
              <Image style={{ width: "100%", height: 330, borderRadius: 4 }} source={{ uri: currentTrack?.coverUrl || currentTrack?.track?.album?.images?.[0]?.url }} />
              <View style={{ marginTop: 20, flexDirection: "row", justifyContent: "space-between" }}>
                <View>
                  <Text style={{ fontSize: 18, fontWeight: "bold", color: "white" }}>{extractTitle(currentTrack)}</Text>
                  <Text style={{ color: "#D3D3D3", marginTop: 4 }}>{extractArtist(currentTrack)}</Text>
                </View>
                <AntDesign name="heart" size={24} color="#1DB954" />
              </View>

              <View style={{ marginTop: 10 }}>
                <View style={{ width: "100%", marginTop: 10, height: 3, backgroundColor: "gray", borderRadius: 5 }}>
                  <View style={[styles.progressBar, { width: `${(progress || 0) * 100}%` }]} />
                  <View style={[{ position: "absolute", top: -5, width: 12, height: 12, borderRadius: 6, backgroundColor: "white" }, { left: `${(progress || 0) * 100}%`, marginLeft: -6 }]} />
                </View>
                <View style={{ marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <Text style={{ color: "#D3D3D3" }}>{formatTime(currentTime)}</Text>
                  <Text style={{ color: "#D3D3D3" }}>{formatTime(totalDuration)}</Text>
                </View>
              </View>

              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 17 }}>
                <Pressable>
                  <FontAwesome name="arrows" size={30} color="#03C03C" />
                </Pressable>
                <Pressable onPress={playPreviousTrack}>
                  <Ionicons name="play-skip-back" size={30} color="white" />
                </Pressable>
                <Pressable onPress={handlePlayPause}>
                  {isPlaying ? <AntDesign name="pausecircle" size={60} color="white" /> : <Pressable onPress={handlePlayPause} style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: "white", justifyContent: "center", alignItems: "center" }}><Entypo name="controller-play" size={26} color="black" /></Pressable>}
                </Pressable>
                <Pressable onPress={playNextTrack}>
                  <Ionicons name="play-skip-forward" size={30} color="white" />
                </Pressable>
                <Pressable>
                  <Feather name="repeat" size={30} color="#03C03C" />
                </Pressable>
              </View>
            </View>
          </View>
        </ModalContent>
      </BottomModal>
    </>
  );
};

export default LikedSongsScreen;

const styles = StyleSheet.create({
  progressBar: {
    height: "100%",
    backgroundColor: "white",
  },
});

// helper: format milliseconds -> "m:ss"
function formatTime(ms) {
  if (!ms || ms <= 0) return "0:00";
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// simple play/pause toggle for the current sound instance
async function handlePlayPause() {
  try {
    if (!currentSound) return;
    if (isPlaying) {
      await currentSound.pauseAsync();
      setIsPlaying(false);
    } else {
      await currentSound.playAsync();
      setIsPlaying(true);
    }
  } catch (err) {
    console.warn("play/pause error", err?.message || err);
  }
}
