import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

const SPOTIFY_BASE = "https://api.spotify.com/v1";

async function getToken() {
  const t = await AsyncStorage.getItem("token");
  if (t) return t;
  return null;
}

async function fetchSpotify(endpoint, params = {}) {
  const token = await getToken();
  if (!token) throw new Error("No Spotify token available");
  const url = `${SPOTIFY_BASE}/${endpoint.replace(/^\/+/, "")}`;
  const res = await axios.get(url, {
    headers: { Authorization: `Bearer ${token}` },
    params,
  });
  return res.data;
}

async function getTopTracks({ limit = 12, time_range = "short_term" } = {}) {
  return fetchSpotify("me/top/tracks", { limit, time_range });
}

async function getTopArtists({ limit = 12, time_range = "short_term" } = {}) {
  return fetchSpotify("me/top/artists", { limit, time_range });
}

async function getRecentlyPlayed({ limit = 20 } = {}) {
  return fetchSpotify("me/player/recently-played", { limit });
}

async function getSavedEpisodes({ limit = 8 } = {}) {
  return fetchSpotify("me/episodes", { limit });
}

export {
  fetchSpotify,
  getToken,
  getTopTracks,
  getTopArtists,
  getRecentlyPlayed,
  getSavedEpisodes,
};