import React from "react";
import { View, Text, Image, Pressable, StyleSheet } from "react-native";

export default function TrackCard({ item, onPress }) {
  const cover =
    item?.cover ||
    item?.coverUrl ||
    item?.imageUrl ||
    item?.album?.images?.[0]?.url ||
    item?.albumCover ||
    `https://picsum.photos/200?u=${item?._id || item?.id || item?.title}`;

  const title = item?.title || item?.name || "Untitled";
  const artist =
    item?.artist ||
    (Array.isArray(item?.artists) && item.artists.map(a => a.name).join(", ")) ||
    "Unknown";

  return (
    <Pressable
      onPress={onPress}
      style={styles.card}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Image source={{ uri: cover }} style={styles.image} />
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.artist} numberOfLines={1}>
        {artist}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 130,
    marginRight: 12,
  },
  image: {
    width: 130,
    height: 130,
    borderRadius: 10,
    backgroundColor: "#222",
  },
  title: {
    color: "white",
    fontWeight: "700",
    fontSize: 13,
    marginTop: 8,
  },
  artist: {
    color: "#b3b3b3",
    fontSize: 12,
    marginTop: 2,
  },
});