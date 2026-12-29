require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const path = require("path");
const mongoose = require("mongoose");

const app = express();

// Database Connection
const connectDB = require("./config/dbConnection");
connectDB();

// Middleware
app.use(
  cors({
    origin: true,
    credentials: true
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

// Routes
const authRoutes = require("./routes/auth.routes");
const songRoutes = require("./routes/song.routes");
const playlistRoutes = require("./routes/playlist.routes");

app.use("/auth", authRoutes);
app.use("/songs", songRoutes);
app.use("/playlists", playlistRoutes);

// Health Check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
  });
});

// SPA Fallback (Express 5 safe) — runs after all API routes & static files
app.use((req, res, next) => {
  if (
    req.method === "GET" &&
    !req.path.startsWith("/css/") &&
    !req.path.startsWith("/js/") &&
    !req.path.startsWith("/auth/") &&
    !req.path.startsWith("/songs/") &&
    !req.path.startsWith("/health")
  ) {
    return res.sendFile(path.join(__dirname, "public", "index.html"));
  }
  next();
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Internal Server Error" });
});

// Server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
