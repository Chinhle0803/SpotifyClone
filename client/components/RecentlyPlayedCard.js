// components/RecentlyPlayedCard.js
import React from "react";
import { View, Text, Image, Pressable, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";

/**
 * RecentlyPlayedCard - safe version
 * Accepts `item` that may be:
 *  - server song: { title, artist, coverUrl, _id }
 *  - spotify-like track: { name, artists: [{name}], album: { images: [{url}] }, id }
 *  - or partially missing fields
 */

export default function RecentlyPlayedCard({ item }) {
  const navigation = useNavigation();

  // Defensive: if no item, show placeholder card (don't crash)
  if (!item) {
    return (
      <View style={styles.card}>
        <View style={styles.imagePlaceholder} />
        <View style={styles.info}>
          <Text style={styles.title}>Unknown</Text>
          <Text style={styles.artist}>—</Text>
        </View>
      </View>
    );
  }

  // Safely extract values using optional chaining and fallbacks
  const title = item?.title || item?.name || item?.track?.name || "Untitled";
  const artist =
    item?.artist ||
    (Array.isArray(item?.artists) && item.artists.map((a) => a.name).join(", ")) ||
    (Array.isArray(item?.track?.artists) && item.track.artists.map((a) => a.name).join(", ")) ||
    "Unknown";

  // Prefer: coverUrl -> album.images[0].url -> images[0].url -> fallback avatar
  const imageUrl =
    item?.coverUrl ||
    item?.album?.images?.[0]?.url ||
    item?.images?.[0]?.url ||
    item?.track?.album?.images?.[0]?.url ||
    `https://i.pravatar.cc/150?u=${encodeURIComponent(title)}`;

  const id = item?._id || item?.id || item?.uri || null;

  return (
    <Pressable
      style={styles.card}
      onPress={() =>
        id &&
        navigation.navigate("Player", {
          songId: id,
          title,
          artist,
          cover: imageUrl,
        })
      }
    >
      <Image source={{ uri: imageUrl }} style={styles.image} />
      <View style={styles.info}>
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        <Text numberOfLines={1} style={styles.artist}>
          {artist}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 150,
    marginHorizontal: 8,
    backgroundColor: "#282828",
    borderRadius: 6,
    padding: 8,
    alignItems: "flex-start",
  },
  image: {
    width: 134,
    height: 134,
    borderRadius: 6,
    backgroundColor: "#111",
  },
  imagePlaceholder: {
    width: 134,
    height: 134,
    borderRadius: 6,
    backgroundColor: "#111",
  },
  info: {
    marginTop: 8,
    width: "100%",
  },
  title: {
    color: "white",
    fontWeight: "700",
  },
  artist: {
    color: "#b3b3b3",
    fontSize: 12,
    marginTop: 4,
  },
});
