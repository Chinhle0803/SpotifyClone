import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
  FlatList,Platform 
} from "react-native";
import React, { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { EvilIcons, AntDesign } from "@expo/vector-icons";
import CategoryCard from "../components/CategoryCard";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";

const API_BASE =
  Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://localhost:4000";

export default function SearchScreen() {
  const [genres, setGenres] = useState([]);
  const [sampleSongs, setSampleSongs] = useState([]);
  const navigation = useNavigation();
  const getCategories = async () => {
    try {
      const gRes = await axios.get(`${API_BASE}/api/music/genres`);
      setGenres(gRes.data || []);
      const sRes = await axios.get(`${API_BASE}/api/music/songs`, {
        params: { limit: 20 },
      });
      setSampleSongs(Array.isArray(sRes.data) ? sRes.data : []);
    } catch (e) {
      console.error("Error fetching data:", e.message);
    }
  };

  useEffect(() => {
    getCategories();
  }, []);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.textTitle}>Search</Text>
        <EvilIcons name="camera" size={30} color="white" />
      </View>
      <Pressable
        onPress={() => {
          navigation.navigate("SearchResult");
        }}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          backgroundColor: "white",
          padding: 9,
          flex: 1,
          borderRadius: 3,
          height: 38,
          marginHorizontal: 10,
          marginTop: 15,
        }}
      >
        <AntDesign name="search1" size={20} color="black" />
        <TextInput
          placeholderTextColor={"rgba(19, 19, 19, 1)"}
          placeholder="What do you want to listen to?"
          style={{
            fontWeight: "500",
            color: "black",
            flex: 1,
            outlineStyle: "none",
          }}
        />
      </Pressable>
      <View style={styles.content}>
        <Text style={{ color: "white", fontSize: 16, fontWeight: "600" }}>
          Browse all
        </Text>
        {/* Genres */}
        <View style={{ marginTop: 20 }}>
          <Text
            style={{ color: "white", fontSize: 18, fontWeight: "700" }}
          >
            Genres
          </Text>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              marginTop: 10,
            }}
          >
            {genres.map((g) => (
              <Pressable
                key={g}
                onPress={() => navigation.navigate("SearchResult", { query: g })}
                style={{
                  backgroundColor: "#333",
                  padding: 10,
                  borderRadius: 8,
                  margin: 6,
                }}
              >
                <Text style={{ color: "white", fontWeight: "600" }}>{g}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        {/* Sample songs */}
        <View style={{ marginTop: 25 }}>
          <Text
            style={{ color: "white", fontSize: 18, fontWeight: "700" }}
          >
            Songs
          </Text>
          {sampleSongs.map((s) => (
            <Pressable
              key={s._id}
              onPress={() => navigation.navigate("SearchResult", { query: s.title })}
              style={{
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: "#222",
              }}
            >
              <Text style={{ color: "white", fontWeight: "600" }}>{s.title}</Text>
              <Text style={{ color: "#b3b3b3" }} numberOfLines={1}>
                {s.artist}
                {s.genre ? ` · ${s.genre}` : ""}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#121212",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    marginHorizontal: 10,
  },
  textTitle: {
    fontSize: 25,
    fontWeight: 700,
    color: "white",
  },
  content: {
    marginHorizontal: 10,
    marginTop: 8,
  },
});
