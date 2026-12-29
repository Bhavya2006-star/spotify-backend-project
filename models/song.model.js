const mongoose = require("mongoose");

const songSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    artist: { type: String, required: true, trim: true },
    album: { type: String, default: "Single", trim: true },
    duration: { type: Number, default: 0, min: 0 },
    genre: { type: String, default: "", trim: true },
    coverUrl: { type: String, default: "", trim: true },
    audioUrl: { type: String, default: "", trim: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Song", songSchema);