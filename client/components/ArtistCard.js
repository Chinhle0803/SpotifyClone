import { StyleSheet, Text, View, Image, Pressable } from "react-native";
import React from "react";
import { useNavigation } from "@react-navigation/native";

const ArtistCard = ({ item, onPress }) => {
  const navigation = useNavigation();
  const handlePress = () => {
    if (onPress) return onPress();
    navigation.navigate("Album", { id: item.id, url: item.images[0].url, name: item.name });
  };
  return (
    <Pressable
      onPress={handlePress}
      style={styles.card}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Image
        style={styles.image}
        source={{ uri: item.images[0].url }}
      />
      <Text style={styles.name} numberOfLines={1}>{item?.name}</Text>
    </Pressable>
  );
};

export default ArtistCard;

const styles = StyleSheet.create({
  card: {
    width: 110,
    alignItems: "center",
    marginRight: 12,
  },
  image: {
    width: 90,
    height: 90,
    borderRadius: 45,
  },
  name: {
    fontSize: 12,
    fontWeight: "600",
    color: "white",
    marginTop: 8,
    maxWidth: 100,
    textAlign: "center",
  },
});
