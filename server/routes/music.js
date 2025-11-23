// routes/music.js
const express = require("express");
const router = express.Router();
const Song = require("../models/song");

// GET /api/music/songs  -> trả tất cả songs (limit an toàn)
router.get("/songs", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit || "200", 10);
    const search = (req.query.search || "").trim();

    // no search -> return latest
    if (!search) {
      const songs = await Song.find({}).sort({ createdAt: -1 }).limit(limit).lean();
      return res.json(songs);
    }

    // safe regex for fallback
    const esc = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(esc, "i");

    // First try text search (requires text index)
    let songs = [];
    try {
      songs = await Song.find({ $text: { $search: search } }, { score: { $meta: "textScore" } })
        .sort({ score: { $meta: "textScore" }, createdAt: -1 })
        .limit(limit)
        .lean();
    } catch (err) {
      // if text search fails (planner error), fallback silently to regex query
      console.warn("Text search failed, falling back to regex:", err.message || err);
    }

    // If text search returned nothing, run regex search (partial, case-insensitive)
    if (!songs || songs.length === 0) {
      songs = await Song.find({
        $or: [
          { title: re },
          { artist: re },
          { album: re },
          { "artists.name": re }
        ]
      }).sort({ createdAt: -1 }).limit(limit).lean();
    }

    return res.json(songs);
  } catch (err) {
    console.error("GET /songs error:", err);
    return res.status(500).json({ message: "Server error fetching songs" });
  }
});

// GET /api/music/top-tracks -> top theo playCount (nếu có), fallback latest
router.get("/top-tracks", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit || "50", 10);
    const tracks = await Song.find({}).sort({ playCount: -1, createdAt: -1 }).limit(limit).lean();
    return res.json(tracks);
  } catch (err) {
    console.error("GET /top-tracks error:", err);
    return res.status(500).json({ message: "Server error fetching top tracks" });
  }
});

// GET /api/music/artists -> aggregate unique artists
router.get("/artists", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit || "50", 10);
    const artists = await Song.aggregate([
      { $match: { artist: { $exists: true, $ne: "" } } },
      { $group: { _id: "$artist", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
      { $project: { name: "$_id", count: 1, _id: 0 } }
    ]);
    return res.json(artists);
  } catch (err) {
    console.error("GET /artists error:", err);
    return res.status(500).json({ message: "Server error fetching artists" });
  }
});

module.exports = router;
