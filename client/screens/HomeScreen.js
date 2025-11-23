// HomeScreen.js
import React, { useEffect, useState, useCallback } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  Image,
  FlatList,
  SafeAreaView,
  ActivityIndicator,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import {
  MaterialCommunityIcons,
  FontAwesome,
  SimpleLineIcons,
  AntDesign,
} from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import ArtistCard from "../components/ArtistCard";
import RecentlyPlayedCard from "../components/RecentlyPlayedCard";
import TrackCard from "../components/TrackCard";

const API_BASE =
  Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://localhost:4000";

// show limit
const SHOW_LIMIT = 5;

export default function HomeScreen() {
  const [recentlyPlayed, setRecentlyPlayed] = useState([]); // server songs
  const [topArtists, setTopArtists] = useState([]);
  const [topTracks, setTopTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serverError, setServerError] = useState(null);
  const navigation = useNavigation();

  const greetingMessage = useCallback(() => {
    const currentTime = new Date().getHours();
    if (currentTime < 12) return "Good Morning";
    if (currentTime < 16) return "Good Afternoon";
    return "Good Evening";
  }, []);
  const message = greetingMessage();

  const fetchFromServer = async (path) => {
    try {
      const token = await AsyncStorage.getItem("token"); // optional
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
      const res = await axios.get(`${API_BASE}${path}`, { headers });
      return res.data;
    } catch (err) {
      console.log(`fetch ${path} error:`, err?.response?.data || err.message || err);
      throw err;
    }
  };

  const loadAllData = async () => {
    setLoading(true);
    setServerError(null);

    try {
      const [songsData, topTracksData, artistsData] = await Promise.all([
        fetchFromServer("/api/music/songs"),
        fetchFromServer("/api/music/top-tracks"),
        fetchFromServer("/api/music/artists"),
      ]);

      const songs = Array.isArray(songsData) ? songsData : [];

      // Normalize songs and ensure safe fields
      const normalizedSongs = songs.map((s) => {
        const id = s._id || s.id || s.uri || String(Math.random());
        const name = s.title || s.name || (s.track && s.track.name) || "Untitled";
        const artists =
          s.artists ||
          (s.artist ? [{ name: s.artist }] : (s.track && s.track.artists) || []);
        const album =
          s.album ||
          (s.track && s.track.album) ||
          (s.coverUrl ? { images: [{ url: s.coverUrl }] } : { images: [] });
        const cover = album?.images?.[0]?.url || s.coverUrl || `https://i.pravatar.cc/150?u=${id}`;

        return {
          ...s,
          id,
          name,
          title: name,
          artists,
          album,
          coverUrl: cover,
        };
      });

      // limit each list to SHOW_LIMIT
      setRecentlyPlayed(normalizedSongs.slice(0, SHOW_LIMIT));

      const normalizedTopTracks = Array.isArray(topTracksData)
        ? topTracksData.map((s) => {
            const title =
              s.title ||
              s.name ||
              (s.track && s.track.name) ||
              "Untitled";
            const artist =
              s.artist ||
              (Array.isArray(s.artists) && s.artists[0]?.name) ||
              (s.track &&
                Array.isArray(s.track.artists) &&
                s.track.artists[0]?.name) ||
              "Unknown";
            return {
              id: s._id || s.id || s.uri,
              title,
              artist,
              artists:
                s.artists ||
                (s.artist ? [{ name: s.artist }] : (s.track && s.track.artists) || []),
              album:
                s.album ||
                (s.coverUrl
                  ? { images: [{ url: s.coverUrl }] }
                  : (s.track && s.track.album) || { images: [] }),
              coverUrl:
                s.album?.images?.[0]?.url ||
                s.coverUrl ||
                (s.track && s.track.album?.images?.[0]?.url) ||
                null,
              file: s.file || s.audioUrl || s.url, // giữ URL phát nhạc
            };
          })
        : [];

      setTopTracks(normalizedTopTracks.slice(0, SHOW_LIMIT));

      const artists = Array.isArray(artistsData)
        ? artistsData.map((a, idx) => {
            const name = a.name || a._id || String(a) || `artist-${idx}`;
            const id = a._id || name || idx;
            const imageUrl = a.image || a.images?.[0]?.url || `https://i.pravatar.cc/150?u=${encodeURIComponent(name)}`;
            return { id, name, images: [{ url: imageUrl }], count: a.count };
          })
        : [];

      // fallback derive artists from songs if artist endpoint empty
      if (artists.length === 0 && normalizedSongs.length > 0) {
        const map = new Map();
        normalizedSongs.forEach((s) => {
          const key = (s.artist || s.artists?.[0]?.name || "").trim();
          const name = key || s.artists?.[0]?.name;
          if (name && !map.has(name)) {
            map.set(name, {
              id: name,
              name,
              images: [{ url: `https://i.pravatar.cc/150?u=${encodeURIComponent(name)}` }],
            });
          }
        });
        setTopArtists(Array.from(map.values()).slice(0, SHOW_LIMIT));
      } else {
        setTopArtists(artists.slice(0, SHOW_LIMIT));
      }
    } catch (err) {
      setServerError(
        err?.response?.data?.message || err?.message || "Failed to load data from server"
      );
      setRecentlyPlayed([]);
      setTopTracks([]);
      setTopArtists([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const renderRecentlyPlayedItem = ({ item }) => {
    const title = item.title || item.name || "Untitled";
    const artistStr = item.artist || (item.artists ? item.artists.map((a) => a.name).join(", ") : "Unknown");
    const imageUrl = item.coverUrl || item.album?.images?.[0]?.url || `https://i.pravatar.cc/150?u=${item.id}`;
    const id = item._id || item.id || item.uri;

    return (
      <Pressable
        style={styles.itemContainer}
        onPress={() =>
          navigation.navigate("Player", {
            songId: id,
            title,
            artist: artistStr,
            cover: imageUrl,
          })
        }
      >
        {imageUrl ? (
          <Image style={styles.itemImage} source={{ uri: imageUrl }} />
        ) : (
          <View style={styles.itemPlaceholder} />
        )}
        <View style={{ flex: 1, marginHorizontal: 8, justifyContent: "center" }}>
          <Text numberOfLines={2} style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
            {title}
          </Text>
          <Text numberOfLines={1} style={{ color: "#b3b3b3", fontSize: 12 }}>
            {artistStr}
          </Text>
        </View>
      </Pressable>
    );
  };

  if (loading) {
    return (
      <LinearGradient colors={["#040306", "#131624"]} style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#1DB954" />
          <Text style={{ color: "white", marginTop: 10 }}>Loading data...</Text>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={["#040306", "#131624"]} style={{ flex: 1 }}>
      <ScrollView style={{ marginTop: 50 }}>
        <View style={{ padding: 10, flexDirection: "row", justifyContent: "space-between" }}>
          <View>
            <Text style={{ color: "white", fontSize: 30, fontWeight: "bold" }}>{message}</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <FontAwesome name="bell-o" size={24} color="white" style={{ padding: 5, paddingTop: 10 }} />
            <MaterialCommunityIcons name="clock-time-three-outline" size={24} color="white" style={{ padding: 5, paddingTop: 10 }} />
            <Pressable onPress={() => navigation.navigate("Setting")}>
              <SimpleLineIcons name="settings" size={22} color="white" style={{ paddingTop: 10, paddingHorizontal: 5 }} />
            </Pressable>
          </View>
        </View>

        <View style={{ marginHorizontal: 12, marginVertical: 5, flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Pressable style={{ backgroundColor: "#282828", padding: 10, borderRadius: 30 }}>
            <Text style={{ fontSize: 15, color: "white" }}>Music</Text>
          </Pressable>

          <Pressable style={{ backgroundColor: "#282828", padding: 10, borderRadius: 30 }}>
            <Text style={{ fontSize: 15, color: "white" }}>Podcasts & Shows</Text>
          </Pressable>
        </View>

        <View style={{ height: 10 }} />

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Pressable style={styles.badge} onPress={() => navigation.navigate("Liked")}>
            <LinearGradient colors={["#33006F", "#FFFFFF"]}>
              <View style={{ width: 55, height: 55, justifyContent: "center", alignItems: "center" }}>
                <AntDesign name="heart" size={24} color="white" />
              </View>
            </LinearGradient>
            <Text style={{ color: "white", fontSize: 13, fontWeight: "bold" }}>Liked Song</Text>
          </Pressable>

          <View style={styles.badge}>
            <Image style={{ width: 55, height: 55 }} source={{ uri: "https://i.pravatar.cc/100" }} />
            <View style={styles.randomArtist}>
              <Text style={{ color: "white", fontSize: 14, fontWeight: "bold" }}>Hiphop Vietnamese</Text>
            </View>
          </View>
        </View>

        {serverError ? (
          <View style={{ padding: 12, backgroundColor: "#3b2a2a", margin: 10, borderRadius: 6 }}>
            <Text style={{ color: "#ffdede" }}>Server error: {serverError}</Text>
            <Text style={{ color: "#ffdede", fontSize: 12 }}>Please check your backend server.</Text>
          </View>
        ) : null}

        {recentlyPlayed && recentlyPlayed.length > 0 ? (
          <FlatList
            data={recentlyPlayed}
            renderItem={renderRecentlyPlayedItem}
            keyExtractor={(item, idx) => item._id || item.id || item.uri || `rp-${idx}`}
            numColumns={2}
            columnWrapperStyle={{ justifyContent: "space-between" }}
            scrollEnabled={false}
          />
        ) : (
          <View style={{ padding: 16 }}>
            <Text style={{ color: "#b3b3b3" }}>
              No songs found on server.
            </Text>
          </View>
        )}

        <Text style={styles.title}>Your Top Artists</Text>
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {topArtists.map((item, index) => (
              <ArtistCard
                key={item.id ?? index}
                item={item}
                onPress={() =>
                  navigation.navigate("SearchResult", { query: item.name ?? item.id })
                }
              />
            ))}
          </ScrollView>
        </View>

        <View style={{ height: 20 }} />
        <Text style={styles.title}>Recently Played (carousel)</Text>
        <FlatList
          horizontal
          data={recentlyPlayed}
          renderItem={({ item }) => <RecentlyPlayedCard item={item} />}
          keyExtractor={(item, i) => item?.played_at ?? item?.id ?? item?.uri ?? `rp-carousel-${i}`}
          showsHorizontalScrollIndicator={false}
        />

        {/* Your Top Tracks */}
        <Text style={styles.title}>Your Top Tracks</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 6 }}
        >
          {topTracks?.map((t, idx) => {
            const cover =
              t?.cover || t?.coverUrl || t?.imageUrl || t?.albumCover ||
              `https://picsum.photos/200?u=${t?._id || t?.id || idx}`;
            return (
              <TrackCard
                key={t?._id || t?.id || idx}
                item={t}
                onPress={() =>
                  navigation.navigate("Player", {
                    songId: t?._id || t?.id,
                    title: t?.title,
                    artist: t?.artist,
                    cover,
                  })
                }
              />
            );
          })}
        </ScrollView>

        <View style={{ height: 60 }} />
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  title: {
    color: "white",
    fontSize: 19,
    fontWeight: "bold",
    marginHorizontal: 10,
    marginTop: 10,
  },
  badge: {
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    marginHorizontal: 10,
    marginVertical: 8,
    backgroundColor: "#202020",
    borderRadius: 4,
    elevation: 3,
    padding: 8,
  },
  randomArtist: {
    marginLeft: 8,
  },
  itemContainer: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 10,
    marginVertical: 8,
    backgroundColor: "#282828",
    borderRadius: 4,
    elevation: 3,
    padding: 8,
    alignItems: "center",
  },
  itemImage: {
    height: 55,
    width: 55,
    borderRadius: 4,
  },
  itemPlaceholder: {
    height: 55,
    width: 55,
    backgroundColor: "#111",
    borderRadius: 4,
  },
});
