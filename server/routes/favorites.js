const express = require("express");
const router = express.Router();
const Favorite = require("../models/favorite");
const Song = require("../models/song");

// helper: lấy userId từ middleware auth (req.user) hoặc từ query/body (fallback)
function getUserIdFromReq(req) {
  return req.user?.id || req.user?._id || req.body?.userId || req.query?.userId || null;
}

// GET /api/favorites?userId=...  -> trả list favorite (mảng songs)
router.get("/favorites", async (req, res) => {
  try {
    const userId = getUserIdFromReq(req);
    if (!userId) return res.status(400).json({ message: "Missing userId" });

    const favs = await Favorite.find({ user: userId }).populate("song").sort({ createdAt: -1 }).lean();
    const songs = favs.map(f => f.song).filter(Boolean);
    return res.json(songs);
  } catch (err) {
    console.error("GET /favorites error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/favorites/check?songId=...&userId=...
router.get("/favorites/check", async (req, res) => {
  try {
    const userId = getUserIdFromReq(req);
    const songId = req.query.songId;
    if (!userId || !songId) return res.json({ favorite: false });

    const exists = await Favorite.exists({ user: userId, song: songId });
    return res.json({ favorite: !!exists });
  } catch (err) {
    console.error("GET /favorites/check error:", err);
    return res.status(500).json({ favorite: false });
  }
});

// POST /api/favorites  body: { songId, userId? }
// tạo favorite (idempotent)
router.post("/favorites", async (req, res) => {
  try {
    const userId = getUserIdFromReq(req);
    const { songId } = req.body;
    if (!userId || !songId) return res.status(400).json({ message: "Missing userId or songId" });

    // optional: validate song exists
    const song = await Song.findById(songId).lean();
    if (!song) return res.status(404).json({ message: "Song not found" });

    const existing = await Favorite.findOne({ user: userId, song: songId });
    if (existing) return res.json({ message: "Already favorite" });

    const fav = await Favorite.create({ user: userId, song: songId });
    return res.json({ message: "Added", favoriteId: fav._id });
  } catch (err) {
    console.error("POST /favorites error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/favorites/:songId?userId=...
router.delete("/favorites/:songId", async (req, res) => {
  try {
    const userId = getUserIdFromReq(req);
    const { songId } = req.params;
    if (!userId || !songId) return res.status(400).json({ message: "Missing userId or songId" });

    await Favorite.deleteOne({ user: userId, song: songId });
    return res.json({ message: "Removed" });
  } catch (err) {
    console.error("DELETE /favorites error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;