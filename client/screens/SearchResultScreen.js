import { SafeAreaView, StatusBar, StyleSheet, Text, View, TextInput, Pressable, Image, ScrollView, Dimensions, Platform } from 'react-native'
import React, { useState, useEffect } from 'react'
import { Feather, MaterialIcons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
const API_BASE = Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://localhost:4000";
const SearchResultScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const initialQuery = route.params?.query;
    const [input, setInput] = useState('');
    const [result, setResult] = useState([]);
    const [type, setType] = useState('artist');
    const [activeIndex, setActiveIndex] = useState(0);
    const [banner, setBanner] = useState([
        {
            id: 0,
            name: 'artist',
            func: () => {
                setType('artist')
            }
        },
        {
            id: 1,
            name: 'album',
            func: () => {
                setType('album')
            }
        },
        {
            id: 2,
            name: 'playlist',
            func: () => {
                setType('playlist')
            }
        },
    ])
    useEffect(() => {
        if (initialQuery) {
            setType('artist');
            setInput(initialQuery);
        }
    }, [initialQuery]);
    useEffect(() => {
        find(input, type)
        return () => {
        };
    }, [input, type]);
    async function find() {
        const q = input?.trim() || "";
        try {
            const res = await axios.get(`${API_BASE}/api/music/songs`, {
                params: { search: q, limit: 100 }
            });
            let data = Array.isArray(res.data) ? res.data : [];
            // nếu đang ở chế độ artist và có initialQuery -> lọc chính xác theo artist
            if (type === 'artist' && initialQuery) {
                const target = initialQuery.toLowerCase();
                data = data.filter(s => (s.artist || "").toLowerCase() === target);
            }
            setResult(data);
        } catch (e) {
            console.log(e?.response?.data || e.message);
            setResult([]);
        }
    }

    function Nothing() {
        return (
            <View style={{
                justifyContent: 'center',
                alignItems: 'center',
                alignSelf: 'center',
                width: '100%',
            }}>
                <Text style={{ color: 'white', fontSize: 20, fontWeight: '700' }}>Play what you love</Text>
                <Text style={{ color: 'gray' }}>Search for artists, songs, podcasts, and more</Text>
            </View>
        )
    }
    function HandlerPressBanner(index) {
        setActiveIndex(index)
        banner[index].func()
    }
    function Banner() {
        return (
            <ScrollView horizontal style={{ flexDirection: 'row' }}>
                {banner.map((item, index) => {
                    const active = index === activeIndex || (item.name === 'artist' && initialQuery && type === 'artist');
                    return (
                        <View key={item.id} style={{ flexDirection: 'row' }}>
                            <Pressable
                                style={{
                                    backgroundColor: active ? '#1DB954' : '#393646',
                                    paddingHorizontal: 20,
                                    paddingVertical: 10,
                                    margin: 5,
                                    borderRadius: 20,
                                }}
                                onPress={() => HandlerPressBanner(index)}
                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            >
                                <Text style={{ color: '#fff', fontWeight: '600' }}>{item.name}</Text>
                            </Pressable>
                        </View>
                    );
                })}
            </ScrollView >
        )
    }
    function Result() {
        return (
            <ScrollView style={{ marginTop: 10 }}>
                {result.map((s) => (
                    <Pressable
                        key={s._id}
                        onPress={() => navigation.navigate("Player", { songId: s._id })}
                        style={{
                            paddingVertical: 12,
                            paddingHorizontal: 10,
                            marginHorizontal: 4,
                            marginBottom: 10,
                            backgroundColor: "#1e1e1e",
                            borderRadius: 12,
                            flexDirection: "row",
                            alignItems: "center"
                        }}
                    >
                        <View style={{ flex: 1 }}>
                            <Text style={{ color: "white", fontWeight: "700" }} numberOfLines={1}>
                                {s.title || "Untitled"}
                            </Text>
                            <Text style={{ color: "#b3b3b3" }} numberOfLines={1}>
                                {s.artist}{s.genre ? ` · ${s.genre}` : ""}
                            </Text>
                        </View>
                    </Pressable>
                ))}
                {result.length === 0 && (
                    <Text style={{ color: "#888", marginTop: 20, textAlign: "center" }}>Không có kết quả</Text>
                )}
            </ScrollView>
        );
    }
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#0F0F0F', paddingTop: 5 }}>
            <View style={{
                height: 50,
                alignItems: 'center',
                justifyContent: 'space-between',
                flexDirection: 'row'
            }}>
                <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flex: 1,
                    backgroundColor: '#393646',
                    marginLeft: 10,
                    marginRight: 10,
                    borderRadius: 10,
                    paddingVertical: 5,

                }}>
                    <Feather name="search" size={18} color="black" style={{ paddingHorizontal: 10 }} />
                    <TextInput
                        onChangeText={(value) => setInput(value)}
                        style={{ outlineStyle: 'none', flex: 1, height: 30, fontSize: 16, color: '#D8D9DA' }}
                        placeholder='Search' />

                </View>
                <Pressable
                    onPress={() => navigation.navigate('Search')}
                    style={{
                        marginRight: 10
                    }}>
                    <Text style={{ color: '#D8D9DA' }}>Cancel</Text>
                </Pressable>
            </View>
            <View style={{ flex: 1 }}>
                {
                    input.length > 0 ? (
                        <ScrollView>
                            <Banner />
                            <Result />
                        </ScrollView>
                    ) : (
                        <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                            <Nothing />
                        </View>
                    )
                }
            </View>
            <StatusBar />
        </SafeAreaView >
    )
}

export default SearchResultScreen

const styles = StyleSheet.create({})