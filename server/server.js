// server.js
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const app = express();

// Basic middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const cors = require("cors");
app.use(cors()); // for production, configure origin list: cors({ origin: ['https://your.app'] })

// Simple health-check
app.get("/health", (req, res) =>
  res.json({ status: "ok", time: new Date().toISOString() })
);

// Import routes (ensure these files exist)
const musicRoutes = require("./routes/music");
const authRoutes = require("./routes/auth");
const favoritesRoutes = require("./routes/favorites");

// Mount routes (these can be mounted before/after DB connect — they only run once requests come in)
app.use("/api/music", musicRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", favoritesRoutes); // now /api/favorites, /api/favorites/check, /api/favorites (POST/DELETE)

// Error handler (fallback)
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(err.status || 500).json({
    message: err.message || "Internal server error",
  });
});

// Ensure MONGO env var present
const MONGO_URI = process.env.MONGODB_URI;
if (!MONGO_URI) {
  console.error(
    "❌ Please set MONGODB_URI in .env (e.g. mongodb+srv://user:pass@host/dbname)"
  );
  process.exit(1);
}

// Connect to MongoDB and start server
const PORT = parseInt(process.env.PORT || "4000", 10);
mongoose
  .connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => {
    console.log("✅ Connected to MongoDB");

    app.listen(PORT, () => {
      console.log(`Server listening on ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err);
    process.exit(1);
  });

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("❌ Missing MONGODB_URI in .env");
    process.exit(1);
  }
  try {
    await mongoose.connect(uri, {
      // Không cần useNewUrlParser / useUnifiedTopology
      // Có thể thêm dbName nếu URI không chứa
      // dbName: process.env.DB_NAME
    });
    console.log("✅ MongoDB connected");
  } catch (err) {
    console.error("❌ MongoDB connection error:", err.message);
    // In thêm chi tiết topology để debug
    if (err.reason) console.error(err.reason);
    process.exit(1);
  }
}

connectDB();
